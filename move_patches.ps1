$moves = @(
    "index.ts|types\index.ts",
    "platforms.ts|constants\platforms.ts",
    "utils.ts|lib\utils.ts",
    "kv.ts|lib\kv.ts",
    "itad.ts|lib\fetchers\itad.ts",
    "steam.ts|lib\fetchers\steam.ts",
    "watchlist.ts|lib\fetchers\watchlist.ts",
    "search.ts|lib\fetchers\search.ts",
    "HomeClient.tsx|app\_components\HomeClient.tsx",
    "route.ts|app\api\cron\refresh\route.ts",
    "page.tsx|app\page.tsx",
    "wishlist_page.tsx|app\wishlist\page.tsx",
    "CountdownTimer.tsx|components\deals\CountdownTimer.tsx",
    "DealCard.tsx|components\deals\DealCard.tsx"
)

$ok = 0
$skip = 0

foreach ($entry in $moves) {
    $parts = $entry.Split("|")
    $src = $parts[0]
    $dst = $parts[1]

    if (-not (Test-Path $src)) {
        Write-Host "SKIP  $src" -ForegroundColor Yellow
        $skip++
        continue
    }

    $dir = Split-Path $dst -Parent
    if ($dir -and -not (Test-Path $dir)) {
        New-Item -ItemType Directory -Path $dir -Force | Out-Null
    }

    Copy-Item $src $dst -Force
    Remove-Item $src -Force
    Write-Host "OK    $src -> $dst" -ForegroundColor Green
    $ok++
}

Write-Host ""
Write-Host "Done: $ok moved, $skip skipped" -ForegroundColor Cyan
