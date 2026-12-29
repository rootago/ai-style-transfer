# 生成式图像风格迁移

生成式图像风格迁移交互式研究展示页。页面、字体、实验图片、数据、报告和源码均在本地。切换参数时显示相应的实测记录，浏览器无需加载模型。

## 本地预览

解压后在含 `index.html` 的目录运行以下命令。要求 Python 3.9 或更高版本，无需第三方库。

```sh
python scripts/preview.py
```

Windows 可直接双击 `本地预览.cmd`。浏览器会打开随机空闲端口的本机地址。按 Ctrl+C 结束预览。也可运行 `python3 -m http.server 8000 --bind 127.0.0.1` 后访问 <http://127.0.0.1:8000/>。直接双击 HTML 时浏览器可能会拦截读取 JSON。

## 发布

1. 在 GitHub 新建网站仓库，使用 Git 将本站目录的内容推送到 `main` 分支根目录，确保 `index.html` 位于根目录。PDF 约 78 MB，建议使用 Git 命令行推送。
2. 在仓库的 Settings → Pages 选择 Deploy from a branch，选择 `main` 和 `/ (root)`，点击 Save。
3. 等待部署完成，打开 Pages 显示的地址。使用 Vercel 时选择 Other，根目录选本站目录，无需构建命令。

运行页面只需 `index.html`、`style.css`、`app.js`、`assets/` 和 `data/`。发布前请确认公开报告和源码的范围。默认在 github.io 上按项目网址生成仓库链接，其他域名和本地预览显示实验源码下载。若实验仓库另有地址，将 `app.js` 中的 `github=''` 填为实际 URL。

## 数据与复核

- 受控比较中，七项配置包含 MeanFlow 的两种预测方式。单图表使用种子 7 的逐图记录，汇总表先平均两种画风，再统计三个种子。画廊中 DDIM、LCM-LoRA 各有五种画风，CycleGAN、SD-VAE AdaIN 各有两种。
- 中点法的 20 次调用由原权重在 CPU 上补算。逐样本数据见 `scripts/midpoint_cpu.csv`。2 次调用与原实验的 1440 条结果逐条核对，最大绝对误差为 0。
- 仅在原项目内重建数据时需要相邻的 `../HW2/` 和 `../output/pdf/`。安装 Pillow 后运行 `python -B scripts/build_site_data.py`。脚本检查源数据、源码哈希和 WebP 引用，更新本站资源。换算中点法时先在原 PyTorch 环境运行 `python -B scripts/replay_midpoint.py`。部署包已含构建产物。
- 如需复测，可在本机安装 Playwright 和 Chromium 后运行 `node scripts/check.cjs`。测试会在 `../tmp/webqa/` 输出桌面、手机截图，检查触屏滑动、画廊、图表、参数和代码抽屉。

## 代码对照

网页用原始实验清单解析数据。代码框同时读取 data/walkthrough.js，左侧数字对应工程源文件的行号。若只更新报告节选，运行 python -B scripts/sync_walkthrough.py，脚本会对照本站源码压缩包核验原始行与文件哈希。表格按原始值比较，悬停数字可查看未舍入的数值。
