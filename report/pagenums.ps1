param([string]$DocPath, [string]$OutPath)
$ErrorActionPreference = 'Stop'
$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0
$doc = $word.Documents.Open($DocPath, $false, $true)
$sb = New-Object System.Text.StringBuilder
foreach ($p in $doc.Paragraphs) {
  $t = $p.Range.Text
  if ($null -ne $t) {
    $t = ($t -replace "[`r`n`a`t]", " ").Trim()
    if ($t.Length -gt 0 -and $t.Length -lt 130) {
      $pg = $p.Range.Information(3)
      [void]$sb.AppendLine("$pg`t$t")
    }
  }
}
[System.IO.File]::WriteAllText($OutPath, $sb.ToString(), (New-Object System.Text.UTF8Encoding($false)))
$doc.Close(0)
$word.Quit()
[System.Runtime.InteropServices.Marshal]::ReleaseComObject($word) | Out-Null
Write-Output "paragraphs indexed"
