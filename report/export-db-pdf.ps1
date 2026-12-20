param([string]$DocPath, [string]$PdfPath)
$ErrorActionPreference = 'Stop'
$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0
$doc = $word.Documents.Open($DocPath, $false, $true)
$doc.Repaginate()
Write-Output ("pages: " + $doc.ComputeStatistics(2))
if (Test-Path $PdfPath) { Remove-Item $PdfPath -Force }
$doc.ExportAsFixedFormat($PdfPath, 17)
$doc.Close(0)
$word.Quit()
[System.Runtime.InteropServices.Marshal]::ReleaseComObject($word) | Out-Null
Write-Output "pdf exported"
