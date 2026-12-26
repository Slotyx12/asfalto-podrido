# Compone las texturas de los coches: un atlas de color, otro de rugosidad y metal, y las dos carrocerías con dibujo propio.
# Uso (lo llama tools/coches3d.js): powershell -File tools/coches3d.ps1 carpeta-con-las-imagenes carpeta-de-salida
param($Tx,$Out)
Add-Type -AssemblyName System.Drawing
$jpg=[Drawing.Imaging.ImageCodecInfo]::GetImageEncoders()|?{$_.MimeType -eq 'image/jpeg'}
function Save-Jpg($b,$n,$q){$p=New-Object Drawing.Imaging.EncoderParameters 1;$p.Param[0]=New-Object Drawing.Imaging.EncoderParameter ([Drawing.Imaging.Encoder]::Quality),([long]$q);$b.Save((Join-Path $Out $n),$jpg,$p);"$n $([int]((gi (Join-Path $Out $n)).Length/1kb)) KB"}
function New-Lienzo($w,$h){$b=New-Object Drawing.Bitmap $w,$h,([Drawing.Imaging.PixelFormat]::Format24bppRgb);$g=[Drawing.Graphics]::FromImage($b);$g.InterpolationMode='HighQualityBicubic';$g.PixelOffsetMode='HighQuality';$g.TextRenderingHint='AntiAlias';$b,$g}
function Get-Img($n){[Drawing.Image]::FromFile((gi "$Tx/$n.*").FullName)}
function Put-Img($g,$n,$x,$y,$s,$m){$i=Get-Img $n;$a=New-Object Drawing.Imaging.ImageAttributes;$a.SetWrapMode('TileFlipXY');if($m){$a.SetColorMatrix($m)};$g.DrawImage($i,(New-Object Drawing.Rectangle $x,$y,$s,$s),0,0,$i.Width,$i.Height,2,$a);$i.Dispose()}
$Celdas=@(@('luces',0,0,1024),@('bajoLT',1024,0,1024),@('bajo',2048,0,1024),@('bajoGT',0,1024,1024),@('rueda',1024,1024,1024),@('int2',2048,1024,512),@('int1',2560,1024,512),@('rueda4x4',2048,1536,512))
$b,$g=New-Lienzo 3072 2048;$g.Clear([Drawing.Color]::Black);foreach($q in $Celdas){Put-Img $g $q[0] $q[1] $q[2] $q[3]}
# matrícula propia, 480x104 en (2576,1552)
$g.FillRectangle([Drawing.Brushes]::White,2560,1536,512,160);$bl=New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(20,60,170));$g.FillRectangle($bl,2560,1536,68,136);$g.DrawString('E',(New-Object Drawing.Font 'Arial',30,([Drawing.FontStyle]::Bold),([Drawing.GraphicsUnit]::Pixel)),[Drawing.Brushes]::White,2586,1622)
$g.DrawString('1666 KRM',(New-Object Drawing.Font 'Arial Narrow',104,([Drawing.FontStyle]::Bold),([Drawing.GraphicsUnit]::Pixel)),[Drawing.Brushes]::Black,2622,1544);Save-Jpg $b 'coches.jpg' 84
$b,$g=New-Lienzo 1536 1024;$g.Clear([Drawing.Color]::FromArgb(255,130,0));foreach($q in $Celdas){if($q[0] -ne 'luces'){Put-Img $g ($q[0]+'-orm') ($q[1]/2) ($q[2]/2) ($q[3]/2)}};$g.FillRectangle((New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(255,28,0))),0,0,512,512);Save-Jpg $b 'coches-mr.jpg' 86
# patrulla: del blanco y negro americano al azul y blanco, con rótulos propios
$i=Get-Img 'patrulla';$b,$g=New-Lienzo 2048 2048;$g.DrawImage($i,0,0,2048,2048);$i.Dispose();$w=[Drawing.Brushes]::White;$k=[Drawing.Brushes]::Black
$g.FillRectangle($w,980,668,300,104);$g.FillRectangle($w,950,1874,340,104);foreach($r in @(@(735,755,80,75),@(735,1815,80,75),@(1580,770,170,120),@(1580,1755,170,120),@(370,80,140,50))){$g.FillRectangle($k,$r[0],$r[1],$r[2],$r[3])}
$sf=New-Object Drawing.StringFormat;$sf.Alignment='Center';$sf.LineAlignment='Center';foreach($t in @(@(1066,770,1,-1),@(1066,1880,-1,1))){$g.ResetTransform();$g.TranslateTransform($t[0],$t[1]);$g.ScaleTransform($t[2],$t[3]);$g.DrawString("POLIC$([char]0xCD)A",(New-Object Drawing.Font 'Arial',92,([Drawing.FontStyle]::Bold),([Drawing.GraphicsUnit]::Pixel)),$k,0,0,$sf)};$g.ResetTransform()
$m=New-Object Drawing.Imaging.ColorMatrix;$m.Matrix00=.94;$m.Matrix11=.86;$m.Matrix22=.64;$m.Matrix40=.04;$m.Matrix41=.12;$m.Matrix42=.36
$b2,$g2=New-Lienzo 1024 1024;$a=New-Object Drawing.Imaging.ImageAttributes;$a.SetColorMatrix($m);$g2.DrawImage($b,(New-Object Drawing.Rectangle 0,0,1024,1024),0,0,2048,2048,2,$a);Save-Jpg $b2 'patrulla.jpg' 84
# blindado: la chapa casi negra se aclara para poder teñirla
$m=New-Object Drawing.Imaging.ColorMatrix;$m.Matrix00=$m.Matrix11=$m.Matrix22=7;$b,$g=New-Lienzo 1024 1024;Put-Img $g 'blindado' 0 0 1024 $m;Save-Jpg $b 'blindado.jpg' 82
