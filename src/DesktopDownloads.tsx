import { Download, ExternalLink } from 'lucide-react'
import { Pixel } from './Brand'

// Pin the web links to a published release, independent of the version in development.
const version = '1.0.1'
const releases = 'https://github.com/Suchit260/ZERO-TO-AUTOMATION-/releases'
const files = `${releases}/download/v${version}/Zero-To-Automation-`
const windows = (kind: 'Setup' | 'Portable') => `${files}${kind}-${version}-x64.exe`

export function DesktopDownloads() {
  return (
    <div className="desktop-downloads">
      <div className="download-intro">
        <Pixel name="bot" size={56} />
        <div>
          <strong>Play offline · v{version}</strong>
          <p>Includes Python, the editor and all 150 missions.</p>
        </div>
      </div>
      <a className="windows-setup" href={windows('Setup')} download>
        <Download size={23} aria-hidden="true" />
        <span>
          Download for Windows
          <small>Windows 10 / 11 · x64 · 140 MiB</small>
        </span>
      </a>
      <p>
        Open the downloaded setup file to install. These builds are unsigned, so your system may show a
        warning.
      </p>
      <div className="other-builds">
        <a href={windows('Portable')} download>
          Windows portable
        </a>
        <a href={`${files}${version}-universal.dmg`} download>
          macOS · Universal
        </a>
        <a href={`${files}${version}-x86_64.AppImage`} download>
          Linux · AppImage
        </a>
        <a href={`${files}${version}-amd64.deb`} download>
          Linux · Debian
        </a>
      </div>
      <a href={`${releases}/tag/v${version}`} target="_blank" rel="noopener noreferrer">
        Release notes and checksums <ExternalLink size={15} aria-hidden="true" />
      </a>
    </div>
  )
}
