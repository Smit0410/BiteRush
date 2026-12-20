param([string]$PptPath, [string]$PdfPath)
$ErrorActionPreference = 'Stop'
$ppt = New-Object -ComObject PowerPoint.Application
try {
  $pres = $ppt.Presentations.Open($PptPath, -1, 0, 0)
  $pres.SaveAs($PdfPath, 32)
  $pres.Close()
} finally {
  $ppt.Quit()
}
Write-Output "pdf exported"
