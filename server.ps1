# server.ps1 - MyNewsLens Live Aggregator & AI Newsroom
param (
    [int]$Port = 5070
)

$ErrorActionPreference = "Stop"
$scriptDir = $PSScriptRoot
if (-not $scriptDir) { $scriptDir = (Get-Location).Path }

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   MyNewsLens Server (Port $Port)       " -ForegroundColor Yellow
Write-Host "   Local AI Powered News Radar          " -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan

# Feeds Configuration
$GlobalFeeds = @(
    # World
    @{ Name = "BBC"; Url = "https://feeds.bbci.co.uk/news/world/rss.xml"; Cat = "World"; Color = "#bb1919" },
    @{ Name = "NPR"; Url = "https://feeds.npr.org/1001/rss.xml"; Cat = "World"; Color = "#2b7cb6" },
    
    # Tech & Dev
    @{ Name = "ArsTechnica"; Url = "https://feeds.arstechnica.com/arstechnica/index"; Cat = "Tech"; Color = "#ff4e00" },
    @{ Name = "HackerNews"; Url = "https://news.ycombinator.com/rss"; Cat = "Tech"; Color = "#ff6600" },
    
    # Markets / Financial Wires
    @{ Name = "Bloomberg"; Url = "https://news.google.com/rss/search?q=source:Bloomberg&hl=en-US&gl=US&ceid=US:en"; Cat = "Markets"; Color = "#1d4ed8" },
    @{ Name = "Reuters"; Url = "https://news.google.com/rss/search?q=source:Reuters&hl=en-US&gl=US&ceid=US:en"; Cat = "Markets"; Color = "#ea580c" },
    @{ Name = "CNBC"; Url = "https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100003114"; Cat = "Markets"; Color = "#005594" },
    
    # US
    @{ Name = "FoxNews"; Url = "https://moxie.foxnews.com/google-publisher/latest.xml"; Cat = "US"; Color = "#003366" },

    # Sports
    @{ Name = "BBC Sport"; Url = "https://feeds.bbci.co.uk/sport/rss.xml"; Cat = "Sports"; Color = "#eab308" },
    @{ Name = "ESPN"; Url = "https://www.espn.com/espn/rss/news"; Cat = "Sports"; Color = "#dc2626" },

    # Space
    @{ Name = "Space.com"; Url = "https://www.space.com/feeds/all"; Cat = "Space"; Color = "#6366f1" },
    @{ Name = "NASA"; Url = "https://www.nasa.gov/news-release/feed/"; Cat = "Space"; Color = "#0b3d91" },

    # Science
    @{ Name = "SciTechDaily"; Url = "https://scitechdaily.com/feed/"; Cat = "Science"; Color = "#059669" },
    @{ Name = "Live Science"; Url = "https://www.livescience.com/feeds/all"; Cat = "Science"; Color = "#0d9488" }
)

# In-memory news cache (60 seconds TTL)
$NewsCache = @{
    LastUpdated = [DateTime]::MinValue
    Items = @()
}

function Clean-Text([string]$text) {
    if (-not $text) { return "" }
    # Strip HTML tags
    $clean = $text -replace '<[^>]+>', ' '
    # Decode basic entities
    $clean = [System.Net.WebUtility]::HtmlDecode($clean)
    $clean = $clean -replace '\s+', ' '
    return $clean.Trim()
}

function Get-RelativeTime([DateTime]$dt) {
    $diff = [DateTime]::UtcNow - $dt.ToUniversalTime()
    if ($diff.TotalMinutes -lt 1) { return "Just now" }
    if ($diff.TotalMinutes -lt 60) { return "$([int]$diff.TotalMinutes)m ago" }
    if ($diff.TotalHours -lt 24) { return "$([int]$diff.TotalHours)h ago" }
    return "$([int]$diff.TotalDays)d ago"
}

function Fetch-AllNews() {
    $now = [DateTime]::UtcNow
    if (($now - $NewsCache.LastUpdated).TotalSeconds -lt 60 -and $NewsCache.Items.Count -gt 0) {
        return $NewsCache.Items
    }

    Write-Host "[Feeder] Refreshing RSS feeds from web..." -ForegroundColor DarkCyan
    $allItems = [System.Collections.Generic.List[PSCustomObject]]::new()
    $wc = New-Object System.Net.WebClient
    $wc.Encoding = [System.Text.Encoding]::UTF8
    $wc.Headers.Add("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) MyNewsLens/1.0")

    foreach ($feed in $GlobalFeeds) {
        try {
            $raw = $wc.DownloadString($feed.Url)
            $xml = [xml]$raw
            $items = $xml.rss.channel.item
            if (-not $items) { continue }

            $index = 0
            foreach ($item in $items) {
                if ($index -ge 20) { break } # Cap at 20 per source for speed
                $titleVal = if ($item.title.InnerText) { $item.title.InnerText } else { [string]$item.title }
                $title = Clean-Text $titleVal
                # Clean trailing syndication source tags
                $title = $title -replace '\s+-\s+(?:Reuters|Bloomberg(?:\.com)?|BBC News)$', ''
                $descVal = if ($item.description.InnerText) { $item.description.InnerText } else { [string]$item.description }
                $desc = Clean-Text $descVal
                $linkVal = if ($item.link.InnerText) { $item.link.InnerText } else { [string]$item.link }
                $link = if ($linkVal) { $linkVal.Trim() } else { "" }
                $pubDateStr = if ($item.pubDate.InnerText) { $item.pubDate.InnerText } else { [string]$item.pubDate }

                $dt = [DateTime]::UtcNow
                if ($pubDateStr) {
                    try { $dt = [DateTime]::Parse($pubDateStr) } catch {}
                }

                # Extract image thumbnail URL
                $imgUrl = ""
                if ($item.OuterXml -match '(?:url|src)=["'']([^"'']+\.(?:jpg|jpeg|png|webp|avif)[^"'']*)["'']') {
                    $imgUrl = [System.Net.WebUtility]::HtmlDecode($Matches[1].Trim())
                }

                if ($title -and $link) {
                    $id = [System.BitConverter]::ToString([System.Security.Cryptography.MD5]::Create().ComputeHash([System.Text.Encoding]::UTF8.GetBytes($link))) -replace '-', ''
                    $allItems.Add([PSCustomObject]@{
                        id = $id
                        title = $title
                        description = $desc
                        link = $link
                        imageUrl = $imgUrl
                        source = $feed.Name
                        category = $feed.Cat
                        sourceColor = $feed.Color
                        pubDate = $dt.ToString("o")
                        timeAgo = Get-RelativeTime $dt
                        sortEpoch = ([DateTimeOffset]$dt).ToUnixTimeSeconds()
                    })
                    $index++
                }
            }
        } catch {
            Write-Host "  [!] Error pulling $($feed.Name): $_" -ForegroundColor DarkYellow
        }
    }

    # Sort descending by date
    $sorted = $allItems | Sort-Object sortEpoch -Descending
    $NewsCache.Items = @($sorted)
    $NewsCache.LastUpdated = $now
    Write-Host "[Feeder] Ingested $($sorted.Count) live stories." -ForegroundColor Green

    # Persist snapshot for static / GitHub Pages fallback
    try {
        $json = $sorted | ConvertTo-Json -Depth 5 -Compress
        $dataDir = Join-Path $scriptDir "data"
        if (-not (Test-Path $dataDir)) { New-Item -ItemType Directory -Path $dataDir -Force | Out-Null }
        [System.IO.File]::WriteAllText((Join-Path $dataDir "news.json"), $json, [System.Text.Encoding]::UTF8)
    } catch {}

    return $NewsCache.Items
}

# Start HttpListener
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Prefixes.Add("http://127.0.0.1:$Port/")
$listener.Start()
Write-Host "MyNewsLens Live at: http://localhost:$Port/" -ForegroundColor Green

# Content Types
$MimeTypes = @{
    ".html" = "text/html; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".js"   = "application/javascript; charset=utf-8"
    ".json" = "application/json; charset=utf-8"
    ".png"  = "image/png"
    ".svg"  = "image/svg+xml"
}

try {
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response

        try {
            $response.Headers.Add("Access-Control-Allow-Origin", "*")
            $response.Headers.Add("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            $response.Headers.Add("Access-Control-Allow-Headers", "Content-Type")

            if ($request.HttpMethod -eq "OPTIONS") {
                $response.StatusCode = 204
                $response.Close()
                continue
            }

            $path = $request.Url.LocalPath

            # API: /api/news
            if ($path -eq "/api/news") {
                try {
                    $news = Fetch-AllNews
                    $json = $news | ConvertTo-Json -Depth 4
                    $buffer = [System.Text.Encoding]::UTF8.GetBytes($json)
                    $response.ContentType = "application/json; charset=utf-8"
                    $response.ContentLength64 = $buffer.Length
                    $response.OutputStream.Write($buffer, 0, $buffer.Length)
                } catch {
                    $err = @{ error = $_.Exception.Message } | ConvertTo-Json
                    $buffer = [System.Text.Encoding]::UTF8.GetBytes($err)
                    $response.StatusCode = 500
                    $response.ContentLength64 = $buffer.Length
                    $response.OutputStream.Write($buffer, 0, $buffer.Length)
                }
                $response.Close()
                continue
            }

            # API: /api/briefing
            if ($path -eq "/api/briefing" -and $request.HttpMethod -eq "POST") {
                try {
                    $news = Fetch-AllNews
                    $topHeadlines = ($news | Select-Object -First 12 | ForEach-Object { "- [$($_.source)] $($_.title)" }) -join "`n"

                    $systemPrompt = "You are MyNewsLens Executive Editor. Provide a sharp, concise 2-paragraph morning news briefing summarizing the overarching world, tech, and market trends right now based on these headlines. Use bold headers for key themes. Be objective and engaging."
                    $userPrompt = "TOP HEADLINES RIGHT NOW:`n$topHeadlines`n`nDeliver the Executive Briefing."

                    $aiPayload = @{
                        model = "qwen3.8-27b"
                        messages = @(
                            @{ role = "system"; content = $systemPrompt },
                            @{ role = "user"; content = $userPrompt }
                        )
                        temperature = 0.3
                        max_tokens = 600
                    } | ConvertTo-Json

                    $aiRes = Invoke-RestMethod -Uri "http://127.0.0.1:8081/v1/chat/completions" -Method Post -ContentType "application/json" -Body $aiPayload -TimeoutSec 30
                    $briefingText = $aiRes.choices[0].message.content

                    $resJson = @{ briefing = $briefingText; storyCount = $news.Count; timestamp = (Get-Date).ToString("g") } | ConvertTo-Json
                    $buffer = [System.Text.Encoding]::UTF8.GetBytes($resJson)
                    $response.ContentType = "application/json; charset=utf-8"
                    $response.ContentLength64 = $buffer.Length
                    $response.OutputStream.Write($buffer, 0, $buffer.Length)
                } catch {
                    $err = @{ error = $_.Exception.Message } | ConvertTo-Json
                    $buffer = [System.Text.Encoding]::UTF8.GetBytes($err)
                    $response.StatusCode = 500
                    $response.ContentLength64 = $buffer.Length
                    $response.OutputStream.Write($buffer, 0, $buffer.Length)
                }
                $response.Close()
                continue
            }

            # API: /api/digest
            if ($path -eq "/api/digest" -and $request.HttpMethod -eq "POST") {
                try {
                    $bodyReader = New-Object System.IO.StreamReader($request.InputStream, [System.Text.Encoding]::UTF8)
                    $postData = $bodyReader.ReadToEnd() | ConvertFrom-Json
                    $title = $postData.title
                    $desc = $postData.description
                    $src = $postData.source

                    $systemPrompt = "You are MyNewsLens Quick Digest engine. Summarize the following news item in exactly 2 bullet points (What happened, Why it matters), followed by a 1-line 'Critical Angle' on objectivity or context."
                    $userPrompt = "Story: $title`nSource: $src`nDetails: $desc"

                    $aiPayload = @{
                        model = "qwen3.8-27b"
                        messages = @(
                            @{ role = "system"; content = $systemPrompt },
                            @{ role = "user"; content = $userPrompt }
                        )
                        temperature = 0.2
                        max_tokens = 300
                    } | ConvertTo-Json

                    $aiRes = Invoke-RestMethod -Uri "http://127.0.0.1:8081/v1/chat/completions" -Method Post -ContentType "application/json" -Body $aiPayload -TimeoutSec 15
                    $digestText = $aiRes.choices[0].message.content

                    $resJson = @{ digest = $digestText; id = $postData.id } | ConvertTo-Json
                    $buffer = [System.Text.Encoding]::UTF8.GetBytes($resJson)
                    $response.ContentType = "application/json; charset=utf-8"
                    $response.ContentLength64 = $buffer.Length
                    $response.OutputStream.Write($buffer, 0, $buffer.Length)
                } catch {
                    $err = @{ error = $_.Exception.Message } | ConvertTo-Json
                    $buffer = [System.Text.Encoding]::UTF8.GetBytes($err)
                    $response.StatusCode = 500
                    $response.ContentLength64 = $buffer.Length
                    $response.OutputStream.Write($buffer, 0, $buffer.Length)
                }
                $response.Close()
                continue
            }

            # Static File Serving
            if ($path -eq "/" -or $path -eq "") { $path = "/index.html" }
            if ($path.EndsWith("/")) { $path += "index.html" }
            $localPath = Join-Path $scriptDir ($path.TrimStart('/').Replace('/', '\'))
            if ((Test-Path $localPath -PathType Container) -and (Test-Path (Join-Path $localPath "index.html"))) {
                $localPath = Join-Path $localPath "index.html"
            }

            if (Test-Path $localPath -PathType Leaf) {
                $ext = [System.IO.Path]::GetExtension($localPath).ToLower()
                $contentType = if ($MimeTypes.ContainsKey($ext)) { $MimeTypes[$ext] } else { "application/octet-stream" }
                $bytes = [System.IO.File]::ReadAllBytes($localPath)
                $response.ContentType = $contentType
                $response.ContentLength64 = $bytes.Length
                $response.OutputStream.Write($bytes, 0, $bytes.Length)
            } else {
                $response.StatusCode = 404
                $notFound = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
                $response.ContentType = "text/plain; charset=utf-8"
                $response.ContentLength64 = $notFound.Length
                $response.OutputStream.Write($notFound, 0, $notFound.Length)
            }
        } catch {
            Write-Warning "Request error on $path : $_"
        } finally {
            try { $response.Close() } catch {}
        }
    }
} finally {
    $listener.Stop()
    $listener.Close()
}
