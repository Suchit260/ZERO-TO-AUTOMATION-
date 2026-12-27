const publisher = process.env.ZTA_WINDOWS_PUBLISHER?.trim()
const signed =
  !!publisher && !!(process.env.WIN_CSC_LINK || process.env.CSC_LINK) && process.platform === 'win32'
module.exports = {
  appId: 'io.github.suchit260.zerotoautomation',
  productName: 'ZERO TO AUTOMATION',
  copyright: 'Copyright © 2026 Suchit260',
  directories: { output: '../release', buildResources: '../build' },
  files: ['out/**/*', 'game/**/*', 'package.json'],
  asar: true,
  npmRebuild: false,
  forceCodeSigning: signed,
  publish: [
    { provider: 'github', owner: 'Suchit260', repo: 'ZERO-TO-AUTOMATION-', releaseType: 'draft' },
  ],
  win: {
    icon: '../build/icons/robot.ico',
    target: ['nsis', 'portable'],
    ...(signed ? { publisherName: publisher, verifyUpdateCodeSignature: true } : {}),
  },
  nsis: {
    include: '../build/installer.nsh',
    oneClick: false,
    perMachine: false,
    allowToChangeInstallationDirectory: true,
    createDesktopShortcut: true,
    createStartMenuShortcut: true,
    deleteAppDataOnUninstall: false,
    artifactName: 'Zero-To-Automation-Setup-${version}-${arch}.${ext}',
  },
  portable: { artifactName: 'Zero-To-Automation-Portable-${version}-${arch}.${ext}' },
  linux: {
    target: ['AppImage', 'deb'],
    icon: '../build/icons/robot.png',
    category: 'Game',
    maintainer: 'Suchit260 <Suchit260@users.noreply.github.com>',
  },
  extraMetadata: { homepage: 'https://github.com/Suchit260/ZERO-TO-AUTOMATION-', signedUpdates: signed },
  mac: {
    icon: '../build/icons/robot.icns',
    category: 'public.app-category.games',
    target: ['dmg'],
    hardenedRuntime: true,
  },
  artifactName: 'Zero-To-Automation-${version}-${arch}.${ext}',
}
