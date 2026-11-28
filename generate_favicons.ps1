Add-Type -AssemblyName System.Drawing

function Create-SignFavicon {
    param(
        [int]$size,
        [string]$outPath
    )

    $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.Clear([System.Drawing.Color]::Transparent)

    $rect = New-Object System.Drawing.Rectangle(0, 0, $size, $size)
    $innerRect = New-Object System.Drawing.Rectangle(1, 1, ($size - 2), ($size - 2))

    # Background linear gradient #2563EB to #7C3AED
    $c1 = [System.Drawing.Color]::FromArgb(255, 37, 99, 235)
    $c2 = [System.Drawing.Color]::FromArgb(255, 124, 58, 237)
    $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, $c1, $c2, 135.0)
    $g.FillEllipse($brush, $innerRect)

    # Border glow ring
    $borderPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(220, 96, 165, 250), [Math]::Max(1.0, ($size * 0.045)))
    $g.DrawEllipse($borderPen, $innerRect)

    # Gloss arc at top
    $glossPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(75, 255, 255, 255), [Math]::Max(1.0, ($size * 0.035)))
    $glossRect = New-Object System.Drawing.Rectangle([int]($size * 0.18), [int]($size * 0.12), [int]($size * 0.64), [int]($size * 0.45))
    $g.DrawArc($glossPen, $glossRect, 200, 140)

    # Hand symbol (White stroke)
    $handPen = New-Object System.Drawing.Pen([System.Drawing.Color]::White, [Math]::Max(1.6, ($size * 0.078)))
    $handPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $handPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $handPen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round

    $scale = [float]$size / 32.0

    # Draw sign hand (gesture matching Lucide hand-metal)
    # Pinky (right finger up)
    $g.DrawLine($handPen, [float](22.0 * $scale), [float](20.0 * $scale), [float](22.0 * $scale), [float](10.5 * $scale))
    # Index (left finger up)
    $g.DrawLine($handPen, [float](11.5 * $scale), [float](19.0 * $scale), [float](11.5 * $scale), [float](8.5 * $scale))
    # Middle & Ring folded
    $g.DrawLine($handPen, [float](15.0 * $scale), [float](18.5 * $scale), [float](15.0 * $scale), [float](14.5 * $scale))
    $g.DrawLine($handPen, [float](18.5 * $scale), [float](18.5 * $scale), [float](18.5 * $scale), [float](14.5 * $scale))
    # Palm body curve using lines
    $g.DrawLine($handPen, [float](9.5 * $scale), [float](18.5 * $scale), [float](12.0 * $scale), [float](25.0 * $scale))
    $g.DrawLine($handPen, [float](12.0 * $scale), [float](25.0 * $scale), [float](21.0 * $scale), [float](25.0 * $scale))
    $g.DrawLine($handPen, [float](21.0 * $scale), [float](25.0 * $scale), [float](23.5 * $scale), [float](18.5 * $scale))

    # Thumb extended
    $g.DrawLine($handPen, [float](11.0 * $scale), [float](20.0 * $scale), [float](6.5 * $scale), [float](16.5 * $scale))

    # Sparkle / 3D Star Badge at top right
    $starBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 56, 189, 248))
    $starX = [float]($size * 0.70)
    $starY = [float]($size * 0.14)
    $starR = [float]($size * 0.15)
    $g.FillEllipse($starBrush, $starX, $starY, $starR, $starR)

    $starCenter = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
    $g.FillEllipse($starCenter, ($starX + $starR * 0.25), ($starY + $starR * 0.25), ($starR * 0.5), ($starR * 0.5))

    # Clean up
    $handPen.Dispose()
    $borderPen.Dispose()
    $glossPen.Dispose()
    $brush.Dispose()
    $starBrush.Dispose()
    $starCenter.Dispose()
    $g.Dispose()

    $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Host "Created $outPath ($size x $size)"
}

# Create PNG favicons
Create-SignFavicon 16 "assets\images\favicon-16x16.png"
Create-SignFavicon 32 "assets\images\favicon-32x32.png"
Create-SignFavicon 64 "assets\images\favicon.png"
Create-SignFavicon 192 "assets\images\favicon-192x192.png"
Create-SignFavicon 512 "assets\images\android-chrome-512x512.png"

# Create ICO file from 32x32 PNG
$sourceBmp = [System.Drawing.Bitmap]::FromFile("assets\images\favicon-32x32.png")
$iconHandle = $sourceBmp.GetHicon()
$icon = [System.Drawing.Icon]::FromHandle($iconHandle)
$stream = [System.IO.File]::OpenWrite("assets\images\favicon.ico")
$icon.Save($stream)
$stream.Close()
$icon.Dispose()
$sourceBmp.Dispose()

# Also copy favicon.ico to root
Copy-Item "assets\images\favicon.ico" "favicon.ico" -Force
Write-Host "Created assets\images\favicon.ico and root favicon.ico"
