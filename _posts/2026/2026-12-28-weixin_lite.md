---
layout: post
title: weixin_lite：把桌面微信请出内存的轻量消息监听器
categories:
- 技术
tags:
- Python
- 效率工具
---

办公时一直有几个绕不开的矛盾：

- 桌面微信是个内存大户，开着它，电脑风扇就开始起飞；
- 客户的消息不敢漏，手机隔一会儿就想看一眼；
- 可工作时频繁低头看手机，注意力被切得稀碎。

于是写了个小工具 **weixin_lite**：把桌面微信彻底关掉，只让手机微信保持在线，手机收到的微信通知实时转发到电脑，存进本地数据库、弹桌面通知，还能在一个本地网页里翻看最近的聊天。

项目地址：<https://github.com/zhangchunlong/weixin_lite>

## 整体思路

个人微信没有官方 API，想低内存地收消息，只能换个角度：**微信通知本身就是一条消息**。

手机端使用 [SmsForwarder](https://github.com/pppscn/SmsForwarder)（或 Tasker 之类的工具）监听微信的应用通知，再通过 Webhook 转发到电脑上的一个小 HTTP 服务：

    手机微信（保持在线）
        │  应用通知（包名 com.tencent.mm）
        ▼
    SmsForwarder（Webhook 转发 JSON）
        │  POST http://<电脑IP>:8010/msg?token=<token>
        ▼
    wechat_listener.py（单文件）
        ├── SQLite 存储（默认保留 2 天，过期自动清理）
        ├── 桌面通知（Linux notify-send / Windows Toast，WSL2 也可用）
        └── 本地网页 http://localhost:8010（每 5 秒自动刷新）

桌面微信从此不用启动，内存从几百 MB 降到 15~20 MB 左右。

## 几个实现细节

- **零第三方依赖**：只用 Python 标准库（`http.server`、`sqlite3`、`subprocess` 等），拷走单个 `.py` 文件就能跑。
- **去重**：微信通知经常同时/重复触发两次，服务对相同 `(sender, content)` 在 3 秒内自动去重。
- **发送人白名单**：只关注客户或某些群时，可以配置 `watch_senders`，修改 `config.json` 后**自动热加载**，不用重启。默认 `["*"]` 全部接收，`[]` 则全部过滤。
- **图片支持**：转发过来的 base64 图片可以落库并在网页中直接查看，超过大小限制时只保留文字。
- **简单鉴权**：支持 `?token=` 或 `Authorization: Bearer`，避免同局域网内随便被 POST。
- **消息清理**：默认保留 2 天，启动时和之后每小时清理一次，数据库不会无限膨胀。
- **桌面通知**：`notify_method` 支持 `auto` / `notify-send` / `powershell` / `none`；在 WSL2 里会自动调用 Windows 的 PowerShell 弹原生 Toast，且使用 reminder 提醒样式并带提示音，不容易被忽略。
- **兼容性**：`POST /msg` 支持 JSON、表单和纯文本，并兼容 `sender/title/contact/from`、`content/text/msg/body` 等多种字段名，`GET /msg` 也支持。

## 快速开始

1. 获取代码并启动：

        git clone git@github.com:zhangchunlong/weixin_lite.git
        cd weixin_lite
        cp config.example.json config.json
        python3 wechat_listener.py

   首次运行也会自动生成一份默认的 `config.json`。启动后终端会打印本机查看地址和手机转发地址。

2. 配置手机端 SmsForwarder：

   - 发送通道选择 Webhook：`POST http://<电脑IP>:8010/msg?token=<token>`
   - 请求头：`Content-Type: application/json; charset=utf-8`
   - 消息模板：`{"sender":"{{TITLE}}","content":"{{MSG}}"}`
   - 转发规则：应用通知 → 应用包名 `com.tencent.mm`

3. 浏览器打开 `http://localhost:8010`，就能看到最近收到的消息。

## 安全提醒

这个服务是给**局域网内自用**设计的：电脑和手机需要在同一个 WiFi 下，建议在 `config.json` 里配置一个 `token`。不要把 8010 端口直接映射到公网——个人聊天内容不值得冒这个险。

## 最后

weixin_lite 解决的就是那三件小事：桌面微信占内存、怕漏客户消息、上班不想总看手机。现在手机丢在一边，客户消息会通过桌面通知和网页送到眼前，需要回复时再拿起手机就好。

源码和说明都在 <https://github.com/zhangchunlong/weixin_lite>，欢迎按自己的习惯改配置使用。
