# 3D Assets Finder

用一句话搜索 3D 素材，按平台（UE / 3ds Max / Blender）、质量、价格比较。

## 启动
1. `npm install`
2. 复制 `.env.example` 为 `.env`，填 Claude 凭证（系统里已设 `ANTHROPIC_API_KEY` 或执行过 `ant auth login` 可跳过）
3. `npm start`，打开 http://localhost:5173

## 结果从哪来
- 直接读取：Sketchfab、BlenderKit、Poly Haven、3dsky、爱给网
- Claude 联网搜索：Fab、CGTrader、TurboSquid 等英文站；欧模、知末、CG模型网等中文站
- 淘宝禁止程序抓取：填官方淘宝联盟密钥（未实测），或在页面里粘贴淘宝结果

## 打分
- 平台：原生 100，可导入 70，未知 35，不支持 0
- 质量：只用来源给的评分、点赞、下载、贴图、审核信息；没有就不打分
- 价格：越便宜越高；美元按 `.env` 里的固定汇率换算
- 匹配度：Claude 根据标题和标签判断，没有看图
