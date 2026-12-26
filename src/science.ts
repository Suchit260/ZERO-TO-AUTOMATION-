import type { Assignment } from './operations'

const np = 'import numpy as np'
const pd = 'import pandas as pd'
const plt = 'import matplotlib.pyplot as plt'
function experiment(
  title: string,
  signature: string,
  brief: string,
  concept: string,
  plan: string,
  pseudo: string,
  blanks: string,
  target: string,
  cases: Assignment['cases'],
  lib = np,
): Assignment {
  const fn = signature.split('(')[0]
  const example =
    fn +
    '(' +
    cases[0][0].map((x) => JSON.stringify(x).replace(/null/g, 'None')).join(', ') +
    ')\n→ ' +
    JSON.stringify(cases[0][1])
  return {
    fn,
    title,
    name: fn + '.py',
    signature,
    mode: lib === plt ? 'plot' : 'science',
    brief,
    example,
    goal: 'Run ' + fn + '.py against all ' + cases.length + ' datasets.',
    note: 'Trace the example by hand. ' + plan.split('. ')[0] + '.',
    concept,
    plan,
    pseudo,
    blanks,
    target,
    cases,
    template: lib + '\n\ndef ' + signature + ':\n    pass\n',
  }
}

export const science: Assignment[] = [
  experiment(
    'Array Power',
    'surplus(supply, load)',
    'Our solar array and machines report power each hour. Return a list of hourly surplus values. Replace deficits with zero. Both lists have the same length.',
    'NumPy arrays subtract element by element. Plain Python lists do not.',
    'Subtract the load from the supply at each hour. Clip negative results to zero and call tolist().',
    'ARRAY supply − ARRAY load → MAX with zero → LIST',
    'delta = np.array(supply) - ____\nreturn np.maximum(____, 0).tolist()',
    'Compute the whole series without a Python loop.',
    [
      [
        [
          [9, 2, 5],
          [3, 4, 5],
        ],
        [6, 0, 0],
      ],
      [[[], []], []],
      [
        [
          [1, 4],
          [5, 1],
        ],
        [0, 3],
      ],
    ],
  ),
  experiment(
    'Weather Station',
    'weather_stats(values)',
    'Summarize a nonempty list of temperatures. Return [mean, median, population variance]. Round each to two decimal places.',
    'Variance measures spread by averaging squared distances from the mean. A median is less sensitive to extreme values.',
    'Calculate three statistics from the same readings. Use np.var with its default population divisor and round at the end.',
    'MEAN, MEDIAN, VARIANCE → ROUND each',
    'return [round(f(values), 2) for f in (np.mean, ____, ____)]',
    'Check how a single extreme value changes the mean and median.',
    [
      [[[2, 4, 6]], [4, 4, 2.67]],
      [[[9]], [9, 9, 0]],
      [[[-4, 2, 2, 8]], [2, 2, 18]],
      [[[1, 1, 1, 9]], [3, 1, 12]],
    ],
  ),
  experiment(
    'Faulty Probes',
    'clean(readings)',
    'Heat sensors use None for missing data and negative numbers for faults. Return valid readings in their original order. Keep zero.',
    'A Pandas Series keeps an index. A Boolean mask selects the rows that meet a condition.',
    'Discard missing values first. Use a comparison on the remaining Series and convert the filtered result to a list.',
    'SERIES → DROP missing → KEEP nonnegative → LIST',
    's = pd.Series(readings, dtype=float).dropna()\nreturn s[s ____ 0].tolist()',
    'Preserve repeated readings without a second pass in Python.',
    [
      [[[null, 4, -2, 0, 4]], [4, 0, 4]],
      [[[null, -2]], []],
      [[[2, 3]], [2, 3]],
      [[[]], []],
    ],
    pd,
  ),
  experiment(
    'Harvest Audit',
    'harvest_csv(text)',
    'Read CSV text with columns plot and kg. Sum kg for each plot, ignoring blank weights. Return a dictionary mapping plot names to totals.',
    'StringIO treats text as a file. Pandas groups equal keys before aggregation.',
    'Pass StringIO(text) to pd.read_csv. Group by plot, select kg, sum and convert to a dictionary.',
    'READ CSV → GROUP plots → SUM kg → DICT',
    'from io import StringIO\ndf = pd.read_csv(StringIO(text))\nreturn df.groupby(____)["kg"].____().to_dict()',
    'Keep the result correct if two plot names share a prefix.',
    [
      [['plot,kg\nA,2\nB,3\nA,5'], { A: 7, B: 3 }],
      [['plot,kg\n'], {}],
      [['plot,kg\nEast,4\nEast,\nEast2,7'], { East: 4, East2: 7 }],
    ],
    pd,
  ),
  experiment(
    'Wind Watch',
    'risk(wind, limit)',
    'Find the observed probability of wind at or above the launch limit. Return a fraction from 0 to 1, or 0 when there are no samples.',
    'The average of a Boolean array is the proportion of True values.',
    'Check whether the sample is empty. Otherwise compare the array with the limit and average the mask.',
    'IF empty return zero → COUNT unsafe / COUNT all',
    'if not wind: return ____\nreturn np.mean(np.array(wind) ____ limit)',
    'Avoid constructing a second list of unsafe measurements.',
    [
      [[[2, 5, 8, 1], 5], 0.5],
      [[[], 4], 0],
      [[[9, 9, 9], 9], 1],
      [[[2, 4], 8], 0],
    ],
  ),
  experiment(
    'Radio Sampling',
    'sample(signal, stride)',
    'The radio has limited capacity. Keep every stride-th reading starting at index zero. Return the arithmetic mean of that sample or 0 for no readings. Stride is positive.',
    'Systematic sampling uses fixed intervals. A periodic signal can bias a sample.',
    'Slice the signal using stride as the step. Average only the retained readings.',
    'SELECT indices 0, stride, 2 × stride … → AVERAGE',
    'subset = signal[::____]\nreturn np.mean(____) if subset else 0',
    'Predict when sampling every second reading would be misleading.',
    [
      [[[2, 100, 6, 100], 2], 4],
      [[[7, 3, 4], 5], 7],
      [[[], 1], 0],
      [[[6, 9, 3], 1], 6],
    ],
  ),
  experiment(
    'Water and Yield',
    'correlation(water, yield_kg)',
    'Return the Pearson correlation between water and harvest weight rounded to two decimals. The paired lists are nonempty. Return 0 if either series is constant.',
    'Correlation measures linear association from −1 to 1. It cannot establish cause.',
    'Check the range of each series with np.ptp. If both vary, use the off-diagonal entry of the correlation matrix.',
    'IF either range is zero → 0, ELSE correlation matrix → row 0 column 1',
    'if np.ptp(water) == 0 or ____: return 0\nreturn round(np.corrcoef(water, yield_kg)[____], 2)',
    'Make the function symmetric when inputs are exchanged.',
    [
      [
        [
          [1, 2, 3],
          [9, 5, 1],
        ],
        -1,
      ],
      [
        [
          [1, 2, 3],
          [1, 0, 1],
        ],
        0,
      ],
      [
        [
          [1, 1],
          [3, 4],
        ],
        0,
      ],
      [
        [
          [2, 4, 6],
          [4, 6, 8],
        ],
        1,
      ],
    ],
  ),
  experiment(
    'Demand Signal',
    'rolling(values, window)',
    'Compute the moving average of power demand for each complete window. Return a list. The window size is a positive integer.',
    'A rolling statistic summarizes a sliding window over a time series.',
    'Create a Series and call rolling(window). Compute the mean and drop missing entries from the start.',
    'SLIDE window → MEAN per window → DROP incomplete',
    's = pd.Series(values, dtype=float)\nreturn s.rolling(____).mean().____().tolist()',
    'Use the library rolling operation to avoid rebuilding each window.',
    [
      [
        [[2, 4, 6, 8], 2],
        [3, 5, 7],
      ],
      [[[4], 3], []],
      [
        [[6, 3, 0, 9], 3],
        [3, 4],
      ],
    ],
    pd,
  ),
  experiment(
    'Load Profile',
    'power_plot(ticks, power)',
    'Return a Matplotlib Axes with one line of power against ticks. Label the horizontal axis Tick and the vertical axis Power. The first dataset will appear in the chart viewer.',
    'An Axes owns the marks and labels inside a Matplotlib figure. Explicit axes make charts easier to test.',
    'Make a figure and axes with plt.subplots(). Plot ticks as x and power as y. Set both labels and return the axes.',
    'CREATE axes → PLOT one line → LABEL axes → RETURN axes',
    'fig, ax = plt.subplots()\nax.plot(____, power)\nax.set_xlabel("Tick")\nax.set_ylabel(____)\nreturn ax',
    'Add a title and markers that remain readable in grayscale.',
    [
      [
        [
          [1, 2, 3, 4],
          [4, 9, 2, 7],
        ],
        'labeled line',
      ],
      [
        [
          [0, 4, 8],
          [5, 0, 3],
        ],
        'labeled line',
      ],
    ],
    plt,
  ),
  experiment(
    'Energy Reserve',
    'reserve(demand, output)',
    'Size a battery for a shift. Return the smallest starting charge that keeps charge nonnegative after every tick. Store all surplus with no capacity limit. Demand and output are aligned lists.',
    'Cumulative sums reveal how a sequence of small deficits can drain a battery.',
    'Subtract production from demand for each tick. Find the maximum running deficit, including zero before the first reading.',
    'CUMULATIVE SUM of demand − output → MAX including 0',
    'deficits = np.cumsum(np.array(demand) - ____)\nreturn max([0] + ____.tolist())',
    'Compute the answer in one pass with a running total.',
    [
      [
        [
          [5, 1, 6],
          [1, 3, 2],
        ],
        6,
      ],
      [
        [
          [1, 2],
          [5, 0],
        ],
        0,
      ],
      [[[], []], 0],
      [
        [
          [8, 1],
          [1, 20],
        ],
        7,
      ],
    ],
  ),
  experiment(
    'Feature Workshop',
    'features(samples)',
    'Each crop sample is [water, sun]. Build one row per sample with [1, water, sun, water × sun]. Return a list of rows.',
    'Feature engineering adds inputs such as a constant intercept and interactions to a model.',
    'Read water and sunlight from each row. Add a leading constant and a final product.',
    'FOR water, sun → APPEND constant, water, sun, interaction',
    'return [[1, w, s, ____] for w, s in ____]',
    'Handle an empty training set without a separate branch.',
    [
      [
        [
          [
            [2, 3],
            [1, 4],
          ],
        ],
        [
          [1, 2, 3, 6],
          [1, 1, 4, 4],
        ],
      ],
      [[[]], []],
      [[[[0, 8]]], [[1, 0, 8, 0]]],
    ],
  ),
  experiment(
    'Next Harvest',
    'forecast(x, y, next_x)',
    'Fit a least-squares line with intercept to the paired training observations. Predict crop output at next_x. Round to two decimals. Training x values vary.',
    'Linear regression fits a slope and intercept that minimize the sum of squared residuals.',
    'Use np.polyfit with degree one to fit the line. Multiply the slope by the new input and add the intercept.',
    'FIT y = m × x + b → PREDICT at next_x → ROUND',
    'm, b = np.polyfit(x, y, ____)\nreturn round(m * ____ + b, 2)',
    'Separate training and inference so one fit can serve several predictions.',
    [
      [[[1, 2, 3], [4, 7, 10], 5], 16],
      [[[0, 1, 2], [2, 4, 3], 4], 4.5],
      [[[1, 2, 3], [6, 4, 2], 4], 0],
    ],
  ),
  experiment(
    'Inspection Gate',
    'faults(scores, threshold)',
    'A logistic model supplies raw scores for machine faults. Convert each score z to probability 1 / (1 + exp(−z)). Return a list of 1 for probabilities at or above threshold and 0 otherwise.',
    'A sigmoid maps raw scores to probabilities. A threshold turns those probabilities into decisions.',
    'Make a numeric array. Apply the sigmoid before comparing probabilities to the threshold.',
    'SIGMOID each score → COMPARE → INTEGER LIST',
    'prob = 1 / (1 + np.exp(-np.array(____)))\nreturn (prob >= ____).astype(int).tolist()',
    'Avoid overflow for very large negative scores.',
    [
      [
        [[-2, 0, 2], 0.5],
        [0, 1, 1],
      ],
      [
        [[0, 1, 3], 0.8],
        [0, 0, 1],
      ],
      [[[], 0.1], []],
    ],
  ),
  experiment(
    'Irrigation Policy',
    'irrigate(rows)',
    'Classify each [soil moisture, rain probability] reading. Return "water" below 20 moisture, "wait" from 20 to below 50 when rain probability is at least 0.6, "water" otherwise below 50, and "off" at 50 or above.',
    'A decision tree splits inputs using thresholds. The order of its branches matters.',
    'Check dry soil and saturated soil first. Only use the rain forecast for the middle range.',
    'IF dry → water, IF saturated → off, ELSE branch on rain',
    'for moisture, rain in rows:\n    if moisture < ____: result.append("water")\n    elif ____: result.append("off")\n    # handle the middle range',
    'Visit the forecast only when it can change the decision.',
    [
      [
        [
          [
            [10, 1],
            [36, 0.7],
            [50, 0],
          ],
        ],
        ['water', 'wait', 'off'],
      ],
      [
        [
          [
            [20, 0.6],
            [49, 0.5],
          ],
        ],
        ['wait', 'water'],
      ],
      [[[]], []],
    ],
  ),
  experiment(
    'Sector Assignment',
    'clusters(points, hubs)',
    'Assign each [x, y] drone to its nearest hub by Euclidean distance. Return zero-based hub indexes, choosing the earliest on ties. At least one hub exists.',
    'Nearest-centroid assignment is one half of a k-means iteration. Squared distance preserves the ordering.',
    'Subtract the point from all hubs. Sum squares across the coordinate axis. Choose the first minimum index.',
    'FOR each point → SQUARED distances → ARGMIN',
    'centers = np.array(hubs)\nreturn [int(np.argmin(np.sum((centers - p)**2, axis=____))) for p in ____]',
    'Avoid square roots and avoid allocating all point pairs at once.',
    [
      [
        [
          [
            [1, 0],
            [3, 3],
            [2, 0],
          ],
          [
            [0, 0],
            [4, 0],
          ],
        ],
        [0, 1, 0],
      ],
      [[[], [[0, 0]]], []],
      [
        [
          [[1, 2]],
          [
            [1, 8],
            [4, 6],
            [1, 3],
          ],
        ],
        [2],
      ],
    ],
  ),
  experiment(
    'Signal Neuron',
    'neuron(inputs, weights, bias)',
    'Compute the output of one control neuron. Multiply matching inputs and weights, sum, add the bias, then apply ReLU, which replaces negative results with zero.',
    'A neuron combines a weighted sum with a nonlinear activation.',
    'Compute the dot product. Add the bias before testing whether the result is positive.',
    'DOT inputs and weights → ADD bias → MAX with zero',
    'z = np.dot(____, weights) + ____\nreturn max(0, z)',
    'Support any matching input lengths without hardcoded indexes.',
    [
      [[[2, 3], [1, -1], 4], 3],
      [[[1, 1], [-2, -3], 1], 0],
      [[[1, 2, 3], [2, 1, 2], -1], 9],
    ],
  ),
  experiment(
    'Holdout Review',
    'mae(actual, predicted)',
    'Compare predicted and observed yields on unseen plots. Return the mean absolute error rounded to two decimals. Lists are aligned and nonempty.',
    'A holdout measures generalization. Absolute errors prevent positive and negative misses from cancelling.',
    'Subtract the aligned arrays. Take absolute values, then average and round.',
    'MEAN of ABSOLUTE residuals → ROUND',
    'errors = np.array(actual) - ____\nreturn round(np.mean(np.abs(____)), 2)',
    'Explain the resulting score in the original units.',
    [
      [
        [
          [3, 9, 2],
          [1, 10, 2],
        ],
        1,
      ],
      [
        [
          [1, 2, 3],
          [2, 1, 3],
        ],
        0.67,
      ],
      [[[0], [0]], 0],
    ],
  ),
  experiment(
    'Missed Alarms',
    'recall(actual, alerts)',
    'Compute fault recall from two aligned binary lists. Among true faults, what fraction triggered an alert? Round to two decimals. Return zero when no faults occurred.',
    'Recall measures missed positives. Correctly ignored healthy machines do not improve recall.',
    'Select the alert flags at positions where actual is one. Compute the mean of those flags if any exist.',
    'FILTER actual faults → MEAN detected → ROUND',
    'flags = np.array(alerts)[np.array(actual)==____]\nreturn round(np.mean(flags), 2) if len(flags) else ____',
    'Count hits and faults with a single pass over paired labels.',
    [
      [
        [
          [1, 0, 1, 1],
          [1, 1, 1, 0],
        ],
        0.67,
      ],
      [
        [
          [0, 0],
          [1, 1],
        ],
        0,
      ],
      [
        [
          [1, 0],
          [1, 0],
        ],
        1,
      ],
    ],
  ),
  experiment(
    'Learning to Scout',
    'update(old, reward, future, alpha, gamma)',
    'Update the scout’s estimate for one action. The target is reward plus gamma times the largest future score, or just reward for an empty future. Move alpha of the way from old to that target. Round to two decimals.',
    'Q-learning updates action values from rewards and a discounted estimate of future opportunities.',
    'Find the best next value, using zero only if the list is empty. Add discounted future value to the reward. Blend the target with the old estimate.',
    'TARGET = reward + discount × best next → OLD + rate × (target − old)',
    'target = reward + gamma * max(____, default=0)\nreturn round(old + ____ * (target - old), 2)',
    'Keep negative next values when every available move has a penalty.',
    [
      [[2, 1, [4, 8], 0.5, 0.5], 3.5],
      [[4, -2, [], 0.25, 0.9], 2.5],
      [[0, 1, [-5, -2], 1, 0.6], -0.2],
    ],
  ),
  experiment(
    'Autopilot Trial',
    'autopilot(battery, costs, values)',
    'Select the highest value affordable scouting mission. Break ties by lower energy cost, then lower index. Return its zero-based index, or −1 if none are affordable.',
    'An autonomous policy filters unsafe actions before comparing their predicted rewards.',
    'Enumerate the two aligned lists together. Rank feasible choices by negative value, cost, then index.',
    'FILTER cost ≤ battery → MIN of (−value, cost, index) → INDEX or −1',
    'choices = [(-v, c, i) for i,(c,v) in enumerate(zip(costs,values)) if ____]\nreturn min(choices)[____] if choices else -1',
    'Use constant extra memory when ranking thousands of choices.',
    [
      [[4, [6, 3, 2], [10, 7, 7]], 2],
      [[0, [1], [2]], -1],
      [[5, [2, 2, 4], [8, 8, 7]], 0],
      [[9, [3, 6], [1, 2]], 1],
    ],
  ),
]
