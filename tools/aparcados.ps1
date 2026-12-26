# Prepara las texturas de los coches aparcados. Primera pasada (sin salida): BMP de 768 de cada carrocería para clasificar triángulos.
# Segunda pasada: atlas 3072x1536 con la chapa en gris (el color lo pone cada coche del juego), ruedas y faros.
param($Tx,$Out,$Lista)
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing @'
using System;using System.Drawing;using System.Drawing.Imaging;using System.Runtime.InteropServices;
public static class Tx{
 public static Bitmap Lee(string f,int s){var b=new Bitmap(s,s,PixelFormat.Format24bppRgb);using(var i=Image.FromFile(f))using(var g=Graphics.FromImage(b)){g.InterpolationMode=System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic;g.PixelOffsetMode=System.Drawing.Drawing2D.PixelOffsetMode.HighQuality;g.Clear(Color.Black);var a=new ImageAttributes();a.SetWrapMode(System.Drawing.Drawing2D.WrapMode.TileFlipXY);g.DrawImage(i,new Rectangle(0,0,s,s),0,0,i.Width,i.Height,GraphicsUnit.Pixel,a);}return b;}
 public static void Gris(Bitmap b){var d=b.LockBits(new Rectangle(0,0,b.Width,b.Height),ImageLockMode.ReadWrite,b.PixelFormat);var p=new byte[d.Stride*b.Height];Marshal.Copy(d.Scan0,p,0,p.Length);var h=new int[256];for(int i=0;i<p.Length;i+=3){int M=Math.Max(p[i],Math.Max(p[i+1],p[i+2])),m=Math.Min(p[i],Math.Min(p[i+1],p[i+2]));if(M-m>M*.35&&M>20)h[M]++;}int t=0,n=0;foreach(var x in h)t+=x;int r=255;for(;r>0;r--){n+=h[r];if(n>t*.25)break;}
  for(int i=0;i<p.Length;i+=3){int M=Math.Max(p[i],Math.Max(p[i+1],p[i+2])),m=Math.Min(p[i],Math.Min(p[i+1],p[i+2]));double s=M>0?(M-m)/(double)M:0,k=Math.Min(1,Math.Max(0,(s-.15)/.2));double v=Math.Min(255,M*245.0/r)*k+M*(1-k);p[i]=p[i+1]=p[i+2]=(byte)v;}Marshal.Copy(p,0,d.Scan0,p.Length);b.UnlockBits(d);Console.WriteLine("chapa "+r);}
}
'@
if(-not $Out){foreach($n in $Lista.Split(',')){$b=[Tx]::Lee((gi "$Tx/$n.*"|select -First 1).FullName,768);$b.Save("$Tx/$n-768.bmp",[Drawing.Imaging.ImageFormat]::Bmp);$b.Dispose()};exit}
$b=New-Object Drawing.Bitmap 3072,1536,([Drawing.Imaging.PixelFormat]::Format24bppRgb);$g=[Drawing.Graphics]::FromImage($b);$i=0
foreach($n in $Lista.Split(',')){$s=if($i -lt 7){768}else{384};$t=[Tx]::Lee((gi "$Tx/$n.*"|?{$_.Extension -ne '.bmp'}|select -First 1).FullName,$s);if($i -lt 7){[Tx]::Gris($t);$g.DrawImage($t,($i%4)*768,[math]::Floor($i/4)*768,768,768)}else{$j=$i-7;$g.DrawImage($t,2304+($j%2)*384,768+[math]::Floor($j/2)*384,384,384)};$t.Dispose();$i++}
$g.FillRectangle([Drawing.Brushes]::White,3064,1144,8,8)
$c=[Drawing.Imaging.ImageCodecInfo]::GetImageEncoders()|?{$_.MimeType -eq 'image/jpeg'};$p=New-Object Drawing.Imaging.EncoderParameters 1;$p.Param[0]=New-Object Drawing.Imaging.EncoderParameter ([Drawing.Imaging.Encoder]::Quality),([long]82);$b.Save("$Out/aparcados.jpg",$c,$p);"aparcados.jpg $([int]((gi "$Out/aparcados.jpg").Length/1kb)) KB"
