param([Parameter(Mandatory)][string]$InstallDir)
$ErrorActionPreference = 'Stop'
$sid = 'S-1-15-2-1'
$required = [System.Security.AccessControl.FileSystemRights]::ReadAndExecute
foreach ($name in @('.', 'ZERO TO AUTOMATION.exe', 'icudtl.dat', 'resources\app.asar')) {
    $path = Join-Path $InstallDir $name
    $rules = (Get-Acl -LiteralPath $path).GetAccessRules($true, $true, [System.Security.Principal.SecurityIdentifier])
    $allowed = $rules | Where-Object {
        $_.IdentityReference.Value -eq $sid -and $_.AccessControlType -eq 'Allow' -and
        ($_.FileSystemRights -band $required) -eq $required
    }
    if (!$allowed) { throw "Missing sandbox access on $path" }
    Write-Output "Verified sandbox read and execute on $path"
}
