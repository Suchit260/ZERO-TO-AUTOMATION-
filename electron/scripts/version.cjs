const pkg = require('../package.json')
const version = pkg.version
if (!/^\d+\.\d+\.\d+$/.test(version) || version !== require('../../package.json').version)
  throw Error('Use the same x.y.z in both manifests')
if (process.env.GITHUB_REF_TYPE === 'tag' && process.env.GITHUB_REF_NAME !== 'v' + version)
  throw Error('Tag must match v' + version)
