@echo off
set "BAT_SELF=%~f0"
start "" powershell -NoProfile -ExecutionPolicy Bypass -STA -WindowStyle Hidden -Command "try{$b=[IO.File]::ReadAllBytes($env:BAT_SELF);try{$t=(New-Object Text.UTF8Encoding($false,$true)).GetString($b)}catch{$t=[Text.Encoding]::Default.GetString($b)};$m='#===PS_'+'START===';$p=$t.IndexOf($m);if($p -ge 0){iex $t.Substring($p+$m.Length)}}catch{Add-Type -AssemblyName System.Windows.Forms;[Windows.Forms.MessageBox]::Show($_.Exception.ToString(),'启动失败')}"
exit /b
#===PS_START===
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 -bor [Net.SecurityProtocolType]::Tls11 -bor [Net.SecurityProtocolType]::Tls

$script:cancelFlag = $false
$script:isRunning = $false
$script:baseDir = Split-Path -Parent $env:BAT_SELF
$script:lastOutDir = $script:baseDir

function New-HttpClient([string]$referer = '') {
    $wc = New-Object System.Net.WebClient
    $wc.Encoding = [System.Text.Encoding]::UTF8
    $wc.Headers.Add('User-Agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36')
    if (-not [string]::IsNullOrWhiteSpace($referer)) {
        $wc.Headers.Add('Referer', $referer)
    }
    $wc.Headers.Add('Accept-Language', 'zh-CN,zh;q=0.9')
    return $wc
}

function Fetch-Text([string]$url, [string]$referer = '') {
    if ($url.StartsWith('//')) { $url = 'https:' + $url }
    $wc = New-HttpClient $referer
    try { return $wc.DownloadString($url) } finally { $wc.Dispose() }
}

function Fetch-Bytes([string]$url, [string]$referer = '') {
    if ($url.StartsWith('//')) { $url = 'https:' + $url }
    $refs = New-Object System.Collections.ArrayList
    foreach ($r in @($referer, 'https://www.sanguosha.cn/', 'https://m.sanguosha.cn/', 'https://sanguosha.cn/', 'https://www.yokagames.com/', 'https://web.sanguosha.com/', 'https://wiki.biligame.com/', '')) {
        if (-not $refs.Contains($r)) { [void]$refs.Add($r) }
    }
    $lastErr = $null
    foreach ($ref in $refs) {
        $wc = New-HttpClient $ref
        try { return $wc.DownloadData($url) } catch { $lastErr = $_; try { $rp = $_.Exception.Response; if (-not $rp -and $_.Exception.InnerException) { $rp = $_.Exception.InnerException.Response }; if ($rp) { $sr = New-Object IO.StreamReader($rp.GetResponseStream(), [Text.Encoding]::UTF8); $bd = $sr.ReadToEnd(); $sr.Close(); if ($bd -match '<Message>([^<]+)</Message>') { $script:lastHttpDetail = $Matches[1] } } } catch {} } finally { $wc.Dispose() }
    }
    $em = $lastErr.Exception.Message; if ($script:lastHttpDetail) { $em = "$em [$($script:lastHttpDetail)]"; $script:lastHttpDetail = '' }; throw (New-Object System.Exception($em))
}

function Save-Utf8([string]$path, [string]$content) {
    [IO.File]::WriteAllText($path, $content, (New-Object Text.UTF8Encoding($false)))
}

function Sanitize-FileName([string]$name, [int]$maxLen = 80) {
    if ([string]::IsNullOrWhiteSpace($name)) { return 'voice' }
    $clean = [regex]::Replace($name, '[\\/:*?"<>|\r\n\t]+', '_').Trim(' ', '.', '_')
    if ($clean.Length -gt $maxLen) { $clean = $clean.Substring(0, $maxLen).Trim(' ', '.', '_') }
    if ([string]::IsNullOrWhiteSpace($clean)) { return 'voice' }
    return $clean
}

function Strip-Html([string]$fragment) {
    if (-not $fragment) { return '' }
    $s = [regex]::Replace($fragment, '(?i)<br\s*/?>', ' / ')
    $s = [regex]::Replace($s, '(?is)<script[\s\S]*?</script>|<style[\s\S]*?</style>', '')
    $s = [regex]::Replace($s, '<[^>]+>', ' ')
    $s = [System.Net.WebUtility]::HtmlDecode($s)
    return ([regex]::Replace($s, '\s+', ' ')).Trim()
}

function Normalize-Url([string]$u) {
    $u = [System.Net.WebUtility]::HtmlDecode($u).Trim()
    if ($u.StartsWith('//')) { $u = 'https:' + $u }
    return $u
}

function Find-BrowserExe {
    $candidates = @(
        "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
        "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
        "$env:LocalAppData\Google\Chrome\Application\chrome.exe",
        "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
        "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
    )
    foreach ($p in $candidates) {
        if ($p -and (Test-Path $p)) { return $p }
    }
    return $null
}

function Dump-DomWithBrowser([string]$browserExe, [string]$url, [int]$budgetMs = 12000) {
    $tmpDir = Join-Path ([IO.Path]::GetTempPath()) ('bwiki_prof_' + [Guid]::NewGuid().ToString('N').Substring(0, 8))
    New-Item -ItemType Directory -Force -Path $tmpDir | Out-Null
    $proc = $null
    try {
        $psi = New-Object System.Diagnostics.ProcessStartInfo
        $psi.FileName = $browserExe
        $psi.Arguments = "--headless=new --disable-gpu --no-first-run --no-default-browser-check --mute-audio --virtual-time-budget=$budgetMs --user-data-dir=`"$tmpDir`" --dump-dom `"$url`""
        $psi.UseShellExecute = $false
        $psi.RedirectStandardOutput = $true
        $psi.RedirectStandardError = $true
        $psi.CreateNoWindow = $true
        $psi.StandardOutputEncoding = [System.Text.Encoding]::UTF8
        $psi.StandardErrorEncoding = [System.Text.Encoding]::UTF8

        $proc = [System.Diagnostics.Process]::Start($psi)
        $outTask = $proc.StandardOutput.ReadToEndAsync()
        $errTask = $proc.StandardError.ReadToEndAsync()

        $sw = [Diagnostics.Stopwatch]::StartNew()
        while (-not $proc.HasExited) {
            if ($script:cancelFlag -or $sw.ElapsedMilliseconds -gt 35000) {
                try { $proc.Kill() } catch {}
                break
            }
            [System.Windows.Forms.Application]::DoEvents()
            Start-Sleep -Milliseconds 60
        }
        if ($proc.HasExited) {
            $outTask.Wait(3000) | Out-Null
            $errTask.Wait(1000) | Out-Null
            if ($outTask.IsCompleted) { return $outTask.Result }
        }
        return ''
    } finally {
        if ($proc) { try { $proc.Dispose() } catch {} }
        try { Remove-Item -Recurse -Force -ErrorAction SilentlyContinue $tmpDir } catch {}
    }
}

function Resolve-WikiFiles([string]$apiBase, [string[]]$filenames, [string]$referer) {
    $resolved = @{}
    $uniq = New-Object System.Collections.ArrayList
    $seen = New-Object 'System.Collections.Generic.HashSet[string]'
    foreach ($fn in $filenames) {
        if ($fn -and $seen.Add($fn)) { [void]$uniq.Add($fn) }
    }
    for ($i = 0; $i -lt $uniq.Count; $i += 30) {
        $end = [Math]::Min($i + 29, $uniq.Count - 1)
        $batch = @()
        for ($j = $i; $j -le $end; $j++) { $batch += ('File:' + $uniq[$j]) }
        $titles = [Uri]::EscapeDataString(($batch -join '|'))
        $url = "${apiBase}?action=query&titles=$titles&prop=imageinfo&iiprop=url&format=json"
        try {
            $data = Fetch-Text $url $referer | ConvertFrom-Json
            if ($data.query -and $data.query.pages) {
                foreach ($prop in $data.query.pages.PSObject.Properties) {
                    $pg = $prop.Value
                    if ($pg.imageinfo -and $pg.imageinfo.Count -gt 0 -and $pg.imageinfo[0].url) {
                        $title = [string]$pg.title
                        $short = if ($title.Contains(':')) { $title.Substring($title.IndexOf(':') + 1) } else { $title }
                        $resolved[$short] = [string]$pg.imageinfo[0].url
                    }
                }
            }
        } catch {
            Write-Log "[警告] 解析媒体文件批次失败: $($_.Exception.Message)"
        }
    }
    return $resolved
}

function Extract-AudioFromHtml([string]$rawHtml, [System.Collections.ArrayList]$entries, [System.Collections.Generic.HashSet[string]]$seenUrls) {
    if (-not $rawHtml) { return }
    # 先移除 script/style，避免误匹配 JS 代码中的字符串
    $htmlSrc = [regex]::Replace($rawHtml, '(?is)<script[\s\S]*?</script>|<style[\s\S]*?</style>', '')
    $audioUrlRe = [regex]'(?i)(?:https?:)?//[^\s"''<>\\]+?\.(?:mp3|ogg|wav|m4a)(?:\?[^\s"''<>\\]*)?'
    $trRe = [regex]'(?is)<tr\b[^>]*>([\s\S]*?)</tr>'
    $cellRe = [regex]'(?is)<t[hd]\b[^>]*>([\s\S]*?)</t[hd]>'
    $lineSplitRe = [regex]'(?i)(?:<br\s*/?>|</p>|</div>|</li>)'

    # 1. 表格行提取（单行多语音时自动按行拆分）
    foreach ($trMatch in $trRe.Matches($htmlSrc)) {
        $trBody = $trMatch.Groups[1].Value
        $uMatches = $audioUrlRe.Matches($trBody)
        if ($uMatches.Count -eq 0) { continue }

        $trUrls = New-Object System.Collections.ArrayList
        $trSet = New-Object 'System.Collections.Generic.HashSet[string]'
        foreach ($um in $uMatches) {
            $u = Normalize-Url $um.Value
            if ($trSet.Add($u)) { [void]$trUrls.Add($u) }
        }

        if ($trUrls.Count -eq 1) {
            $cells = New-Object System.Collections.ArrayList
            foreach ($cm in $cellRe.Matches($trBody)) {
                $ct = Strip-Html $cm.Groups[1].Value
                if ($ct) { [void]$cells.Add($ct) }
            }
            $summary = $cells -join ' | '
            $u = $trUrls[0]
            if ($seenUrls.Add($u)) {
                [void]$entries.Add(@{ text = $summary; url = $u; source = 'table' })
            }
        } else {
            $chunks = $lineSplitRe.Split($trBody)
            foreach ($ch in $chunks) {
                $cMatches = $audioUrlRe.Matches($ch)
                if ($cMatches.Count -eq 0) { continue }
                $cText = Strip-Html $ch
                foreach ($um in $cMatches) {
                    $u = Normalize-Url $um.Value
                    if ($seenUrls.Add($u)) {
                        [void]$entries.Add(@{ text = $cText; url = $u; source = 'table_line' })
                    }
                }
            }
        }
    }

    # 2. 段落/列表/分块补漏（适配 sgs 非表格排版）
    $blockRe = [regex]'(?is)<(?:p|li|div)\b[^>]*>([\s\S]*?)</(?:p|li|div)>'
    foreach ($bm in $blockRe.Matches($htmlSrc)) {
        $body = $bm.Groups[1].Value
        if ($body.Length -gt 2400) { continue }
        $uMatches = $audioUrlRe.Matches($body)
        if ($uMatches.Count -eq 0) { continue }
        $chunks = $lineSplitRe.Split($body)
        foreach ($ch in $chunks) {
            $cMatches = $audioUrlRe.Matches($ch)
            if ($cMatches.Count -eq 0) { continue }
            $cText = Strip-Html $ch
            foreach ($um in $cMatches) {
                $u = Normalize-Url $um.Value
                if ($seenUrls.Add($u)) {
                    [void]$entries.Add(@{ text = $cText; url = $u; source = 'block' })
                }
            }
        }
    }

    # 3. 全局兜底补漏
    foreach ($um in $audioUrlRe.Matches($htmlSrc)) {
        $u = Normalize-Url $um.Value
        if ($seenUrls.Add($u)) {
            [void]$entries.Add(@{ text = ''; url = $u; source = 'html_fallback' })
        }
    }
}

# ==================== 构建可视化窗体 ====================
$form = New-Object System.Windows.Forms.Form
$form.Text = 'B站三国杀 Wiki 台词语音爬取器 (支持 sgs / msgs / sgsol)'
$form.Size = New-Object System.Drawing.Size(740, 560)
$form.MinimumSize = New-Object System.Drawing.Size(660, 480)
$form.StartPosition = 'CenterScreen'
$form.Font = New-Object System.Drawing.Font('Microsoft YaHei UI', 9.5)

$lblUrl = New-Object System.Windows.Forms.Label
$lblUrl.Text = 'Wiki 链接或武将名：'
$lblUrl.Location = New-Object System.Drawing.Point(16, 18)
$lblUrl.AutoSize = $true

$txtUrl = New-Object System.Windows.Forms.TextBox
$txtUrl.Text = 'https://wiki.biligame.com/sgs/%E5%A8%81%E5%88%98%E5%A4%87'
$txtUrl.Location = New-Object System.Drawing.Point(145, 14)
$txtUrl.Size = New-Object System.Drawing.Size(455, 26)
$txtUrl.Anchor = 'Top,Left,Right'

$cmbSite = New-Object System.Windows.Forms.ComboBox
$cmbSite.DropDownStyle = 'DropDownList'
[void]$cmbSite.Items.Add('sgs (十周年)'); [void]$cmbSite.Items.Add('msgs (移动版/手杀)')
[void]$cmbSite.Items.Add('sgsol (三国杀OL)')
$cmbSite.SelectedIndex = 0
$cmbSite.Location = New-Object System.Drawing.Point(606, 14)
$cmbSite.Size = New-Object System.Drawing.Size(102, 26)
$cmbSite.Anchor = 'Top,Right'

$lblDir = New-Object System.Windows.Forms.Label
$lblDir.Text = '输出根目录：'
$lblDir.Location = New-Object System.Drawing.Point(16, 54)
$lblDir.AutoSize = $true

$txtDir = New-Object System.Windows.Forms.TextBox
$txtDir.Text = $script:baseDir
$txtDir.Location = New-Object System.Drawing.Point(145, 50)
$txtDir.Size = New-Object System.Drawing.Size(455, 26)
$txtDir.Anchor = 'Top,Left,Right'

$btnBrowse = New-Object System.Windows.Forms.Button
$btnBrowse.Text = '浏览...'
$btnBrowse.Location = New-Object System.Drawing.Point(606, 49)
$btnBrowse.Size = New-Object System.Drawing.Size(102, 28)
$btnBrowse.Anchor = 'Top,Right'

$chkAudio = New-Object System.Windows.Forms.CheckBox
$chkAudio.Text = '下载音频文件'
$chkAudio.Checked = $true
$chkAudio.Location = New-Object System.Drawing.Point(145, 88)
$chkAudio.AutoSize = $true

$chkJs = New-Object System.Windows.Forms.CheckBox
$chkJs.Text = '自动调用浏览器渲染动态语音 (sgs 必开)'
$chkJs.Checked = $true
$chkJs.Location = New-Object System.Drawing.Point(255, 88)
$chkJs.AutoSize = $true

$btnStart = New-Object System.Windows.Forms.Button
$btnStart.Text = '开始爬取'
$btnStart.Location = New-Object System.Drawing.Point(410, 118)
$btnStart.Size = New-Object System.Drawing.Size(96, 30)
$btnStart.Anchor = 'Top,Right'

$btnStop = New-Object System.Windows.Forms.Button
$btnStop.Text = '停止'
$btnStop.Enabled = $false
$btnStop.Location = New-Object System.Drawing.Point(514, 118)
$btnStop.Size = New-Object System.Drawing.Size(74, 30)
$btnStop.Anchor = 'Top,Right'

$btnOpen = New-Object System.Windows.Forms.Button
$btnOpen.Text = '打开输出目录'
$btnOpen.Location = New-Object System.Drawing.Point(596, 118)
$btnOpen.Size = New-Object System.Drawing.Size(112, 30)
$btnOpen.Anchor = 'Top,Right'

$progressBar = New-Object System.Windows.Forms.ProgressBar
$progressBar.Location = New-Object System.Drawing.Point(16, 158)
$progressBar.Size = New-Object System.Drawing.Size(692, 20)
$progressBar.Anchor = 'Top,Left,Right'

$lblStatus = New-Object System.Windows.Forms.Label
$lblStatus.Text = '就绪：支持 sgs（十周年）、msgs（移动版/手杀）与 sgsol（三国杀OL）全站词条。'
$lblStatus.Location = New-Object System.Drawing.Point(16, 184)
$lblStatus.Size = New-Object System.Drawing.Size(692, 22)
$lblStatus.Anchor = 'Top,Left,Right'

$txtLog = New-Object System.Windows.Forms.TextBox
$txtLog.Multiline = $true
$txtLog.ReadOnly = $true
$txtLog.ScrollBars = 'Vertical'
$txtLog.BackColor = [System.Drawing.Color]::FromArgb(24, 24, 28)
$txtLog.ForeColor = [System.Drawing.Color]::FromArgb(230, 235, 240)
$txtLog.Font = New-Object System.Drawing.Font('Consolas', 9.5)
$txtLog.Location = New-Object System.Drawing.Point(16, 210)
$txtLog.Size = New-Object System.Drawing.Size(692, 295)
$txtLog.Anchor = 'Top,Bottom,Left,Right'

$form.Controls.AddRange(@($lblUrl, $txtUrl, $cmbSite, $lblDir, $txtDir, $btnBrowse, $chkAudio, $chkJs, $btnStart, $btnStop, $btnOpen, $progressBar, $lblStatus, $txtLog))

function Write-Log([string]$msg) {
    $ts = (Get-Date).ToString('HH:mm:ss')
    $txtLog.AppendText("[$ts] $msg`r`n")
    $txtLog.SelectionStart = $txtLog.TextLength
    $txtLog.ScrollToCaret()
    [System.Windows.Forms.Application]::DoEvents()
}

$form.Add_Shown({
    $form.TopMost = $true
    $form.Activate()
    $form.TopMost = $false
})

$btnBrowse.Add_Click({
    $dlg = New-Object System.Windows.Forms.FolderBrowserDialog
    $dlg.SelectedPath = $txtDir.Text
    if ($dlg.ShowDialog() -eq 'OK') {
        $txtDir.Text = $dlg.SelectedPath
    }
})

$btnOpen.Add_Click({
    $target = if (Test-Path $script:lastOutDir) { $script:lastOutDir } else { $txtDir.Text }
    if (Test-Path $target) {
        Start-Process explorer.exe -ArgumentList "`"$target`""
    } else {
        [System.Windows.Forms.MessageBox]::Show("目录不存在：$target", '提示')
    }
})

$btnStop.Add_Click({
    $script:cancelFlag = $true
    Write-Log '[提示] 已请求停止，等待当前请求结束...'
})

$form.Add_FormClosing({
    $script:cancelFlag = $true
})

$btnStart.Add_Click({
    if ($script:isRunning) { return }
    $rawInput = $txtUrl.Text.Trim()
    if (-not $rawInput) {
        [System.Windows.Forms.MessageBox]::Show('请先输入 Wiki 链接或武将名！', '提示')
        return
    }

    $script:isRunning = $true
    $script:cancelFlag = $false
    $btnStart.Enabled = $false
    $btnBrowse.Enabled = $false
    $btnStop.Enabled = $true
    $txtLog.Clear()
    $progressBar.Value = 0

    try {
        if ($rawInput -notmatch '^https?://') {
            $sitePrefix = if ($cmbSite.SelectedIndex -eq 0) { 'sgs' } elseif ($cmbSite.SelectedIndex -eq 1) { 'msgs' } else { 'sgsol' }
            $pageUrl = "https://wiki.biligame.com/$sitePrefix/" + [Uri]::EscapeDataString($rawInput)
        } else {
            $pageUrl = $rawInput
        }

        $uri = [Uri]$pageUrl
        $parts = @($uri.AbsolutePath.Split('/') | Where-Object { $_ -ne '' })
        if ($parts.Count -lt 2) { throw "无法解析词条路径：$pageUrl" }
        $wikiPrefix = $parts[0]
        $pageTitle = [Uri]::UnescapeDataString(($parts[1..($parts.Count - 1)] -join '/'))
        $apiBase = "$($uri.Scheme)://$($uri.Host)/$wikiPrefix/api.php"
        $siteReferer = "$($uri.Scheme)://$($uri.Host)/$wikiPrefix/"

        $rootDir = $txtDir.Text.Trim()
        if (-not $rootDir) { $rootDir = $script:baseDir }
        $outDir = Join-Path $rootDir ("wiki_voice_" + (Sanitize-FileName $pageTitle))
        $audioDir = Join-Path $outDir 'audio'
        New-Item -ItemType Directory -Force -Path $audioDir | Out-Null
        $script:lastOutDir = $outDir

        $lblStatus.Text = "正在请求词条：$pageTitle ..."
        Write-Log "目标词条：$pageTitle（站点：$wikiPrefix）"
        Write-Log "请求接口：$apiBase"

        $renderedHtml = ''
        $wikitext = ''
        $apiUrl = "${apiBase}?action=parse&page=$([Uri]::EscapeDataString($pageTitle))&prop=text|wikitext&format=json"
        try {
            $apiJson = Fetch-Text $apiUrl $siteReferer | ConvertFrom-Json
            if ($apiJson.parse) {
                if ($apiJson.parse.text) { $renderedHtml = [string]$apiJson.parse.text.'*' }
                if ($apiJson.parse.wikitext) { $wikitext = [string]$apiJson.parse.wikitext.'*' }
            }
        } catch {
            Write-Log "[提示] MediaWiki API 请求失败，回退直接抓取 HTML：$($_.Exception.Message)"
        }

        if (-not $renderedHtml) {
            Write-Log "直接抓取网页：$pageUrl"
            $renderedHtml = Fetch-Text $pageUrl $siteReferer
        }

        if ($wikitext) {
            Save-Utf8 (Join-Path $outDir 'raw_wikitext.txt') $wikitext
        }

        $entries = New-Object System.Collections.ArrayList
        $seenUrls = New-Object 'System.Collections.Generic.HashSet[string]'

        # 先尝试静态提取
        Extract-AudioFromHtml $renderedHtml $entries $seenUrls

        # 若静态页面含 bikit-audio 动态拼音标签或未提取到音频，自动调用本机 Chrome/Edge 无头渲染
        $hasDynamicAudio = ($renderedHtml -match 'bikit-audio') -or ($entries.Count -eq 0)
        if ($chkJs.Checked -and $hasDynamicAudio -and (-not $script:cancelFlag)) {
            $browserExe = Find-BrowserExe
            if ($browserExe) {
                $lblStatus.Text = '检测到动态语音插件，正在调用本机浏览器渲染真实音频地址...'
                Write-Log "检测到动态语音标签或静态无结果，启动无头浏览器渲染：$browserExe"
                $domHtml = Dump-DomWithBrowser $browserExe $pageUrl 12000
                if ($domHtml) {
                    Write-Log "浏览器渲染完成（DOM 长度 $($domHtml.Length)），开始提取真实音频地址..."
                    Extract-AudioFromHtml $domHtml $entries $seenUrls
                    if ($entries.Count -eq 0) {
                        Save-Utf8 (Join-Path $outDir 'debug_dom.html') $domHtml
                    }
                } else {
                    Write-Log '[警告] 无头浏览器渲染未返回内容（可能超时或被中断）。'
                }
            } else {
                Write-Log '[警告] 未检测到 Chrome 或 Edge，无法渲染 sgs 动态语音。'
            }
        }

        # 补充：从 Wikitext 解析媒体库文件
        if ($wikitext -and (-not $script:cancelFlag)) {
            $fileNameRe = [regex]'(?i)(?:File:|文件:)?([^\s|{}\[\]"''<>\\/=]+\.(?:mp3|ogg|wav|m4a))'
            $wtFiles = New-Object System.Collections.ArrayList
            foreach ($fm in $fileNameRe.Matches($wikitext)) {
                [void]$wtFiles.Add($fm.Groups[1].Value)
            }
            if ($wtFiles.Count -gt 0) {
                Write-Log "从 Wikitext 发现 $($wtFiles.Count) 个音频文件名，正在解析真实地址..."
                $resolved = Resolve-WikiFiles $apiBase @($wtFiles) $siteReferer
                $wtLines = $wikitext -split "`r?`n"
                foreach ($kv in $resolved.GetEnumerator()) {
                    $realUrl = Normalize-Url $kv.Value
                    if (-not $seenUrls.Add($realUrl)) { continue }
                    $ctx = ''
                    foreach ($line in $wtLines) {
                        if ($line.Contains($kv.Key)) {
                            $ctx = ([regex]::Replace($line, '[\[\]{}|]+', ' ')).Trim()
                            break
                        }
                    }
                    [void]$entries.Add(@{ text = $ctx; url = $realUrl; source = 'wikitext' })
                }
            }
        }

        if ($entries.Count -eq 0) {
            Save-Utf8 (Join-Path $outDir 'debug_page.html') $renderedHtml
            $lblStatus.Text = '未匹配到音频链接，已保存调试文件。'
            Write-Log "[提示] 未匹配到音频链接，已保存调试文件到：$outDir"
            return
        }

        $total = $entries.Count
        $progressBar.Maximum = $total
        $progressBar.Value = 0
        Write-Log "共提取到 $total 条语音记录。"

        $results = New-Object System.Collections.ArrayList
        $idx = 0
        $okCount = 0
        foreach ($item in $entries) {
            if ($script:cancelFlag) {
                Write-Log '[已停止] 用户中断了爬取任务。'
                break
            }
            $idx++
            $audioUrl = [string]$item.url
            $uObj = [Uri]$audioUrl
            $ext = [IO.Path]::GetExtension($uObj.AbsolutePath)
            if ([string]::IsNullOrWhiteSpace($ext)) { $ext = '.mp3' }
            $origStem = [Uri]::UnescapeDataString([IO.Path]::GetFileNameWithoutExtension($uObj.AbsolutePath))
            $rawLabel = if ($item.text) { [string]$item.text } else { $origStem }
            if ($rawLabel.Length -gt 36) { $rawLabel = $rawLabel.Substring(0, 36) }
            $fname = ('{0:D2}_{1}{2}' -f $idx, (Sanitize-FileName $rawLabel 60), $ext)
            $savePath = Join-Path $audioDir $fname

            $status = 'skipped'
            if ($chkAudio.Checked) {
                $lblStatus.Text = "正在下载 ($idx / $total)：$fname"
                try {
                    $bytes = Fetch-Bytes $audioUrl $siteReferer
                    [IO.File]::WriteAllBytes($savePath, $bytes)
                    $status = 'ok'
                    $okCount++
                    Write-Log ("[{0:D2}/{1:D2}] 已下载: {2} ({3} bytes)" -f $idx, $total, $fname, $bytes.Length)
                } catch {
                    $status = 'error: ' + $_.Exception.Message
                    Write-Log ("[{0:D2}/{1:D2}] 下载失败: {2} -> {3}" -f $idx, $total, $audioUrl, $_.Exception.Message)
                }
                Start-Sleep -Milliseconds 180
            } else {
                $showText = if ($item.text) { [string]$item.text } else { $origStem }
                Write-Log ("[{0:D2}/{1:D2}] 已记录: {2}" -f $idx, $total, $showText)
            }

            [void]$results.Add([ordered]@{
                index  = $idx
                file   = $fname
                text   = [string]$item.text
                url    = $audioUrl
                source = [string]$item.source
                status = $status
            })

            $progressBar.Value = $idx
            [System.Windows.Forms.Application]::DoEvents()
        }

        # 导出 voices.json 与 台词清单.txt
        $arr = @($results.ToArray())
        $jsonStr = if ($arr.Count -eq 1) { "[$($arr[0] | ConvertTo-Json -Depth 4)]" } else { ConvertTo-Json -InputObject $arr -Depth 4 }
        Save-Utf8 (Join-Path $outDir 'voices.json') $jsonStr

        $sb = New-Object System.Text.StringBuilder
        foreach ($r in $arr) {
            [void]$sb.AppendLine(('[{0:D2}] {1}' -f $r.index, $r.file))
            if ($r.text) { [void]$sb.AppendLine("  台词/说明: $($r.text)") }
            [void]$sb.AppendLine("  音频链接: $($r.url)")
            [void]$sb.AppendLine('')
        }
        Save-Utf8 (Join-Path $outDir '台词清单.txt') $sb.ToString()

        $doneMsg = if ($chkAudio.Checked) { "完成：共 $total 条，成功下载 $okCount 个音频。" } else { "完成：已导出 $total 条台词记录。" }
        $lblStatus.Text = $doneMsg
        Write-Log "=========================================="
        Write-Log $doneMsg
        Write-Log "输出目录：$outDir"
    } catch {
        $lblStatus.Text = '出错：' + $_.Exception.Message
        Write-Log "[错误] $($_.Exception.Message)"
    } finally {
        $script:isRunning = $false
        $btnStart.Enabled = $true
        $btnBrowse.Enabled = $true
        $btnStop.Enabled = $false
    }
})

[void]$form.ShowDialog()