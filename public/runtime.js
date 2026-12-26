// All world state stays on the UI thread. This worker receives no save data.
;(() => {
  const send = self.postMessage.bind(self)
  const decode = new TextDecoder()
  let vm, signal, data, calls, printing
  function request(type, payload) {
    if (++calls > 12000) throw Error('Execution budget exhausted. Try a smaller loop.')
    Atomics.store(signal, 0, 0)
    send({ type, payload })
    if (Atomics.wait(signal, 0, 0, 600000) === 'timed-out')
      throw Error('Paused for ten minutes. Run again.')
    return decode.decode(data.slice(0, signal[1]))
  }
  async function start(science) {
    importScripts('/python/pyodide.js')
    vm = await loadPyodide({
      indexURL: '/python/',
      jsglobals: Object.create(null),
      stdout: (line) => {
        if (printing++ < 150) send({ type: 'out', payload: line.slice(0, 2000) })
      },
    })
    await vm.loadPackage(science ? ['sqlite3', 'numpy', 'pandas', 'matplotlib'] : ['sqlite3'], {
      messageCallback: () => {},
    })
    if (science) {
      vm.globals.set('_plot', (png) => send({ type: 'plot', payload: png }))
      vm.runPython(`
import os, io, base64
os.environ["MPLBACKEND"]="Agg"
import numpy, pandas, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as _plt
_plt.rcParams.update({"figure.figsize":(6.4,3.6),"figure.autolayout":True})
def _show(*args,**kwargs):
    output=io.BytesIO()
    _plt.savefig(output,format="png",dpi=110)
    if output.tell()>2000000: raise ValueError("Use a smaller chart.")
    _plot(base64.b64encode(output.getvalue()).decode("ascii"))
_plt.show=_show
`)
    }
    // Remove browser capabilities after loading the local interpreter.
    for (const key of [
      'fetch',
      'XMLHttpRequest',
      'WebSocket',
      'EventSource',
      'WebTransport',
      'importScripts',
      'Worker',
      'SharedWorker',
      'BroadcastChannel',
      'indexedDB',
      'caches',
      'navigator',
      'postMessage',
      'Notification',
      'RTCPeerConnection',
    ]) {
      for (let obj = self; obj; obj = Object.getPrototypeOf(obj)) {
        if (Object.hasOwn(obj, key)) {
          try {
            Object.defineProperty(obj, key, { value: undefined, writable: false, configurable: false })
          } catch {}
        }
      }
    }
    vm.globals.set('_exchange', request)
    vm.runPython(`
import sys, json, builtins, traceback, reprlib
class RobotError(Exception): pass
def _action(name,*args):
    if args and not isinstance(args[0],str):
        raise TypeError(name+" expects text in quotes")
    reply=json.loads(_exchange("call",json.dumps([name,*args])[:2048]))
    if "error" in reply: raise RobotError(reply["error"])
    value=reply.get("value")
    return tuple(value) if name=="get_position" else value

def _make(name, takes_arg):
    if takes_arg:
        def command(text): return _action(name,text)
    else:
        def command(): return _action(name)
    command.__name__=name
    return command

_commands={k:_make(k,k in ["move","is_blocked","plant","build","craft","pause_line","start_line"]) for k in
"move is_blocked plant build craft wait collect mine dig harvest water charge scan explore repair get_position get_energy get_inventory get_map get_tile get_resource get_weather get_distance is_empty is_ready is_watered get_production pause_line start_line ship get_yard feed reclaim".split()}
def _belt(x,y,direction):
    if type(x)!=int or type(y)!=int: raise TypeError("Belt coordinates must be integers.")
    return _action("belt",json.dumps([x,y,direction]))
def _dispatch(robot,route):
    if not isinstance(route,(list,tuple)) or len(route)>100: raise TypeError("Supply a list of up to 100 directions.")
    return _action("dispatch",json.dumps([robot,route]))
_commands.update(belt=_belt,dispatch=_dispatch)
def _install(kind,x,y):
    if type(x)!=int or type(y)!=int: raise TypeError("Machine coordinates must be integers.")
    return _action("install",json.dumps([kind,x,y]))
def _order(kind,amount):
    if type(amount)!=int: raise TypeError("Order quantity must be a whole number.")
    return _action("order",json.dumps([kind,amount]))
def _launch(path):
    if not isinstance(path,(list,tuple)) or len(path)>80: raise TypeError("Supply a list of up to 80 directions.")
    return _action("launch",json.dumps(path))
_commands.update(install=_install,order=_order,launch=_launch,get_sky=_make("get_sky",False),boot_center=_make("boot_center",False))
def _open_flights():
    import sqlite3
    rows=_action("get_sky")["log"]
    db=sqlite3.connect(":memory:")
    db.execute("CREATE TABLE flights(tick INTEGER, moves INTEGER, energy INTEGER)")
    db.executemany("INSERT INTO flights VALUES (:tick, :moves, :cost)",rows)
    db.commit()
    return db
_commands["open_flights"]=_open_flights
def _orbital(cmd,count):
    def action(*args):
        if len(args)!=count: raise TypeError(cmd+" needs "+str(count)+" arguments.")
        if cmd in ("fabricate","rover"):
            if not isinstance(args[0],str): raise TypeError("Use a name in quotes.")
        elif any(type(x)!=int for x in args):
            raise TypeError("Use whole numbers for IDs and amounts.")
        return _action(cmd,json.dumps(args))
    return action
for key,count in {"fabricate":1,"settle":1,"upgrade_base":1,"transfer":3,"trade":3,"grow_city":1,"pulse":2,"rover":1,"lift":2,"pour":2,"reset_field":0}.items():
    _commands[key]=_orbital(key,count)
for key in ("get_field","get_space"):
    _commands[key]=_make(key,False)
def _input(prompt=""):
    return json.loads(_exchange("input",str(prompt)[:240]))

def _trace(frame,event,arg):
    if frame.f_code.co_filename!=_filename: return None
    if event=="line":
        stack=[]
        f=frame
        while f and len(stack)<12:
            if f.f_code.co_filename==_filename:stack.append(f.f_code.co_name)
            f=f.f_back
        vals={k[:60]:reprlib.repr(v)[:120] for k,v in list(frame.f_locals.items())[:60] if k not in _commands and not k.startswith("_") and not callable(v)}
        _exchange('line',json.dumps([frame.f_lineno,stack,vals]))
    return _trace

def _check_project(mode,scope,fn,args):
    if mode=="plot":
        ax=fn(*args)
        if not hasattr(ax,"lines") or len(ax.lines)!=1:
            raise AssertionError("Return a Matplotlib Axes with exactly one plotted line.")
        line=ax.lines[0]
        if list(line.get_xdata())!=args[0] or list(line.get_ydata())!=args[1]:
            raise AssertionError("Plot ticks horizontally and power vertically.")
        if ax.get_xlabel()!="Tick" or ax.get_ylabel()!="Power":
            raise AssertionError("Label both axes. Check the capitalization.")
        return "labeled line"
    if mode=="science":
        result=fn(*args)
        if hasattr(result,"tolist"): return result.tolist()
        return result
    if mode=="buffer":
        if not isinstance(fn,type): raise AssertionError("Define Buffer as a class.")
        capacity,events=args
        bays=[fn(capacity),fn(capacity)]
        return [bays[i].push(*item) if item else bays[i].pop() for i,*item in events]
    if mode=="inheritance":
        base=scope.get("Drone")
        if not isinstance(base,type) or not isinstance(fn,type) or fn is base or not issubclass(fn,base):
            raise AssertionError("Keep Drone and define a Freighter subclass.")
        energy,trips=args
        return [[[bot.fly(n),bot.energy] for n in trips] for bot in [base(energy),fn(energy)]]
    if mode=="sql":
        import sqlite3
        db=sqlite3.connect(":memory:")
        try:
            db.execute("CREATE TABLE deliveries(bot TEXT, units INTEGER)")
            db.executemany("INSERT INTO deliveries VALUES (?,?)",args[0])
            db.commit()
            result=fn(db)
            if isinstance(result,list):
                return [list(row) if isinstance(row,tuple) else row for row in result]
            return result
        finally:
            db.close()
    if mode=="workers":
        from collections import deque
        labels,incoming=args
        shared=deque(labels)
        team=[fn(shared),fn(shared)]
        if any(not hasattr(w,"__next__") for w in team):
            raise AssertionError("Each courier must yield one job per turn.")
        delivered=[]
        for i in range(len(labels)+len(incoming)):
            before=list(shared)
            name=["Moss","Ash"][i%2]
            try: label=next(team[i%2])
            except StopIteration: raise AssertionError(name+" stopped while cargo remained.")
            if not before or label!=before[0] or list(shared)!=before[1:]:
                raise AssertionError(name+" must remove and yield one item from the left. Queue before turn "+repr(before))
            delivered.append(label)
            if i==0: shared.extend(incoming)
            print(name+" picked "+label+" · "+str(len(shared))+" left")
        for worker in team:
            try: next(worker)
            except StopIteration: continue
            raise AssertionError("Both couriers should stop when the queue is empty.")
        return delivered
    return fn(*args)

def _execute(src,filename,checks):
    global _filename
    _filename=filename
    scope=dict({} if checks else _commands,__name__="__main__",input=_input)
    try:
        program=compile(src,filename,"exec")
        sys.settrace(_trace)
        exec(program,scope,scope)
        if checks:
            project=json.loads(checks)
            name=project["fn"]
            if not callable(scope.get(name)):
                raise AssertionError("Define "+project["signature"]+" in "+filename+".")
            for index,(args,expected) in enumerate(project["cases"],1):
                inputs=reprlib.repr(tuple(args))
                result=_check_project(project.get("mode"),scope,scope[name],args)
                if index==1 and project.get("mode")=="plot": _show()
                if result!=expected:
                    raise AssertionError(name+inputs+" returned "+reprlib.repr(result)+". Expected "+repr(expected)+".")
                _exchange("checked",str(index))
            print("All "+str(len(project["cases"]))+" checks passed!")
    except BaseException as exc:
        sys.settrace(None)
        loc=[t for t in traceback.extract_tb(exc.__traceback__) if t.filename==filename]
        line=loc[-1].lineno if loc else getattr(exc,"lineno",1)
        return json.dumps([type(exc).__name__,str(exc)[:500],line])
    finally:
        sys.settrace(None)
        if "_plt" in globals(): _plt.close("all")
        sys.stdout.flush()
    return ""
`)
    send({ type: 'ready' })
  }
  self.onmessage = ({ data: m }) => {
    if (m.init) {
      signal = new Int32Array(m.init, 0, 2)
      data = new Uint8Array(m.init, 8)
      start(m.science).catch((e) => send({ type: 'fatal', payload: String(e) }))
    } else {
      printing = calls = 0
      try {
        const run = vm.globals.get('_execute')
        const error = run(m.code, m.name, m.checks)
        run.destroy()
        send({ type: 'end', payload: error ? JSON.parse(error) : null })
      } catch (e) {
        send({ type: 'fatal', payload: String(e) })
      }
    }
  }
})()
