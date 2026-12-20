set -e
R="C:\Users\smitPatel\Desktop\SEM_5\report"
rm -f page-map.json
node build-docx.js
powershell.exe -NoProfile -ExecutionPolicy Bypass -File pagenums.ps1 -DocPath "$R\BiteRush-Project-Report.docx" -OutPath "$R\pages.txt" >/dev/null 2>&1
node map-pages.js
cp page-map.json pmA.json
node build-docx.js
powershell.exe -NoProfile -ExecutionPolicy Bypass -File pagenums.ps1 -DocPath "$R\BiteRush-Project-Report.docx" -OutPath "$R\pages2.txt" >/dev/null 2>&1
cp pages2.txt pages.txt
cp page-map.json pmB.json
node map-pages.js
if diff -q pmB.json page-map.json >/dev/null; then echo MAP_STABLE; else echo MAP_CHANGED; fi
echo "pages: $(awk -F'\t' '{print $1}' pages.txt | sort -n | tail -1)"
rm -f BiteRush-Project-Report.pdf
powershell.exe -NoProfile -ExecutionPolicy Bypass -File export-pdf.ps1 -DocPath "$R\BiteRush-Project-Report.docx" -PdfPath "$R\BiteRush-Project-Report.pdf" >/dev/null 2>&1
ls -la BiteRush-Project-Report.pdf BiteRush-Project-Report.docx | awk '{print $5, $9}'
cp page-map.json page-map.final.json
