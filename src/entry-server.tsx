// @refresh reload
import { createHandler, StartServer } from "@solidjs/start/server";

export default createHandler(() => (
  <StartServer
    document={({ assets, children, scripts }) => (
      <html lang="zh-CN">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>Mastermind 猜色游戏</title>
          <meta
            name="description"
            content="经典 Mastermind 猜色解谜游戏：拖拽颜色破译隐藏密码，难度随关卡递增，支持触屏与键盘操作，进度自动保存。"
          />
          <meta name="theme-color" content="#3b82f6" />
          <meta property="og:title" content="Mastermind 猜色游戏" />
          <meta
            property="og:description"
            content="拖拽颜色破译隐藏密码，标准 Mastermind 反馈，关卡难度信息论递增。"
          />
          <meta property="og:type" content="website" />
          <link rel="icon" href="/favicon.ico" />
          {assets}
        </head>
        <body>
          <div id="app">{children}</div>
          {scripts}
        </body>
      </html>
    )}
  />
));
