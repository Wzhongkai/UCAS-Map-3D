# UCAS Map 3D · 国科大雁栖湖校区

中国科学院大学雁栖湖校区的三维模型。欢迎同学和校友一起补齐建筑、核对入口、修正台阶和道路高差。这个项目由社区维护，部分位置和尺寸仍为估算。

**[在线浏览三维校园](https://wzhongkai.github.io/UCAS-Map-3D/preview.html)**　·　[查看高清全景图](campus.jpg)　·　[下载完整 Blender 工程](https://github.com/Wzhongkai/UCAS-Map-3D/archive/refs/heads/main.zip)　·　[报告模型问题](https://github.com/Wzhongkai/UCAS-Map-3D/issues/new)

[![雁栖湖校区全景，点击进入可旋转、缩放的三维校园](campus.jpg)](https://wzhongkai.github.io/UCAS-Map-3D/preview.html)

点击上图即可在线浏览，无需安装 Blender。试试在搜索栏输入「体育中心」，再点「只看此模型」，就能看到两馆之间的露天院子和天桥。

## 从哪里开始

| 想做什么 | 怎么打开 |
| --- | --- |
| 随便逛逛 | 打开[在线三维预览](https://wzhongkai.github.io/UCAS-Map-3D/preview.html)。先选地点，再选择「人物」步行或「摄像机」飞行。 |
| 离线浏览 | 解压完整工程，双击根目录中的 `preview.html`。模型已内嵌，单独保留这个文件即可离线查看。 |
| 找到某栋楼 | 在预览页搜索中文楼名。左下角会显示模型路径，点击「只看此模型」可以隐藏周围建筑。 |
| 查看全校布局 | 解压完整工程，保留 `models/` 与 `campus.blend` 的相对位置，再用 Blender 打开 [campus.blend](campus.blend)。 |
| 修改一栋楼 | 直接打开 `models/` 中对应的文件，修改后保存。重新打开总布局就能看到变化。 |

工程使用 Blender 5.3.1 制作并验证。总布局通过链接集合（Link）放置各个模型，保留了 123 个相机标记。在时间轴切到第 92 帧查看全校，第 121 帧查看体育中心天桥，第 123 帧查看科艺楼内院。按小键盘 0 进入或退出相机视图。

预览页采用简化材质，摄像机和人物视角会显示轻量化远山。四份参考底图仅在 Blender 中提供。交互浏览需要支持 WebGL 2 的现代浏览器。可以直接打开[中丹大楼](https://wzhongkai.github.io/UCAS-Map-3D/preview.html#sino-danish-center)查看屋顶中庭的圆形天窗。

### 如何漫游和拍照

| 视角 | 操作 |
| --- | --- |
| 1 · 总览 | 左键旋转，右键平移，滚轮缩放。手机上可单指旋转、双指缩放。 |
| 2 · 摄像机 | WASD 保持高度平移，鼠标控制朝向和俯仰。空格或 E 上升，Q 下降，按住 Shift 加速。 |
| 3 · 人物 | WASD 前后左右移动，空格跳跃，按住 Shift 奔跑。可走上[教一北院台阶](https://wzhongkai.github.io/UCAS-Map-3D/preview.html#teaching-01)，也可沿[国科大桥](https://wzhongkai.github.io/UCAS-Map-3D/preview.html#ucas-bridge)过桥。 |

漫游时点击画面后移动鼠标环视，Esc 释放鼠标。浏览器不支持锁定鼠标时，按住拖动即可环视。V 在人物与摄像机之间切换，R 回到出发点。人物模式根据模型表面判断地面、台阶和墙体，树列不参与碰撞。校界设有人物空气墙，往返东西区可走国科大桥或果壳隧道。摄像机仍可飞越校界。部分建筑只有外立面，卡住时可用 R 复位。

**逛图书馆**　在[图书馆总览](https://wzhongkai.github.io/UCAS-Map-3D/preview.html#library)点「走进内院」，可沿上层回廊绕露天中庭一圈。从广场出发也可走大台阶下左右两侧的通道，在下层汇到南侧唯一的内梯，再上到回廊。

**从学园一看灯塔**　从[学园一二层西门](https://wzhongkai.github.io/UCAS-Map-3D/preview.html#college-01-west)出发，沿红砖平台走到灯塔书吧。学园间的东西向直路与平台等高，走到门前才下台阶到[学园二一层北门](https://wzhongkai.github.io/UCAS-Map-3D/preview.html#college-02-north)。位置参考[卫星图](https://www.google.com.hk/maps/@40.40989,116.67336,168m/data=!3m1!1e3?hl=zh-CN)、[改造后的俯拍](https://www.chinanews.com/sh/2024/10-14/10301124.shtml)与校友核对，台阶和平台尺寸为估算。

**沿国科西路往北走**　从[教一南路](https://wzhongkai.github.io/UCAS-Map-3D/preview.html#teaching-01-south)绕过钟塔，经过国科大桥，到[教三至西区北门的下坡](https://wzhongkai.github.io/UCAS-Map-3D/preview.html#west-north-road)。坡度按模型两端高程估算，沿街植物、灯具、路缘和局部接坡为示意。

**逛教三**　[首层门厅](https://wzhongkai.github.io/UCAS-Map-3D/preview.html#teaching-03-f1)与教一 0 层同高。还可以从[二层阳台](https://wzhongkai.github.io/UCAS-Map-3D/preview.html#teaching-03-f2)俯看庭院，或进入[三层 308](https://wzhongkai.github.io/UCAS-Map-3D/preview.html#teaching-03-f3)。前三层参考 7 号楼现场楼层图，西实验楼保留外观。楼层高度、部分房间、座位及门的开合状态为近似还原，仅供模型漫游。

**手机横屏**　直接把手机横过来，或在竖屏时点「横屏」。如果浏览器无法自动旋转，网页会自行切换为横向布局。左手推摇杆移动，摄像机保持当前高度，右手滑动画面转向，点「跳跃」或按住「上升」「下降」。点「拍照」可保存当前构图。横屏漫游时点「总览」可重新搜索地点。

**用实景照片帮助修正模型**

1. 搜索建筑，调整到与实景相近的角度。按 P 或点「拍照」即可截取没有控件的模型画面。可以单独下载截图，或复制机位链接分享构图。
2. 选「添加实景照片」，检查两张图。选图与拼图在浏览器本地完成。可以直接下载对照图，不必公开。
3. 如需反馈，请先遮挡人脸、车牌等隐私信息，确认有权公开照片。勾选确认后点「复制对照图并打开 Issue」。登录 GitHub 后，在正文粘贴图片，电脑上按 Ctrl+V 或 ⌘V，手机上长按正文选择粘贴。如果浏览器不允许复制，请下载对照图，再以附件形式添加。
4. 确认图片预览、机位链接和观察方向，补充需要修正的地方，再提交公开的 Issue。机位链接只记录模型中的视角参数，页面会加载最新模型。请保留对照图以便核对修改前的效果。

### 合并后如何更新预览

模型修改合入 `main` 后，[更新三维预览](https://github.com/Wzhongkai/UCAS-Map-3D/actions/workflows/preview.yml) 会在 GitHub 上运行 Blender，读取 `campus.blend` 和关联模型，生成并提交 `preview.html`、`campus.jpg`，再发布到 GitHub Pages。贡献者只需提交模型。新增建筑时，请同时在总布局里链接它的集合。

发布需要几分钟。点击上面的工作流链接可以查看进度，维护者也可点 **Run workflow** 重新生成。修改网页请编辑 [tools/preview](tools/preview/) 下的模板和脚本，导出时会将它们内嵌到一个 HTML 文件中。直接修改根目录的预览会在下次导出时被覆盖。

本地可在仓库根目录用 Blender 5.3.1 生成同样的两个文件。

```sh
blender -b --factory-startup --disable-autoexec campus.blend --python-exit-code 1 --python tools/preview/build.py
```

## 目录

总布局负责位置、朝向、相机和全局光照。`models/` 下有 152 个子文件，包含独立建筑、相连的建筑群和场地设施。文件名采用小写英文和连字符，楼号用两位数字，Blender 集合保留中文名。

| 目录 | 文件数 | 内容 |
| --- | ---: | --- |
| [academic](models/academic/) | 12 | 图书馆、教一至教三、学园一至四、科研楼 |
| [sports](models/sports/) | 5 | 体育中心、学生礼堂、羽毛球馆、运动场等 |
| [dining](models/dining/) | 5 | 一至五食堂、果壳咖啡与书吧 |
| [services](models/services/) | 14 | 国际会议中心、行政楼、校医院、邮政与快递站等 |
| [housing](models/housing/) | 25 | 学生公寓、教职工宿舍 |
| [landmarks](models/landmarks/) | 3 | 钟塔、纪念灯塔与书吧、升旗台 |
| [gates](models/gates/) | 6 | 各校门与校园围墙 |
| [transport](models/transport/) | 4 | 国科大桥、果壳隧道、校内及校外车行路 |
| [grounds](models/grounds/) | 23 | 地形、广场、台阶、步道、绿化、水面与远山 |
| [annex](models/annex/) | 51 | 附属建筑、天文设施与山脚院落 |
| [reference](models/reference/) | 4 | 默认隐藏的建筑底面、道路中心线、场地及周边地表 |

### 相连的建筑怎么分

共用连廊或外墙的建筑放在同一个文件中。以 [体育中心](models/sports/sports-center.blend) 为例，展开右上角的「模型｜体育中心（体育馆与游泳馆）」就能分别选择北体育馆、南游泳馆、东西天桥、露天院子与门厅、共用外墙与屋面。隔广场相对的 [学生礼堂](models/sports/auditorium.blend) 单独维护。

| 要修改的部位 | 文件 |
| --- | --- |
| [果壳咖啡与二层书吧](https://wzhongkai.github.io/UCAS-Map-3D/preview.html#guoke-cafe)在学园一北侧，移动[学园一](models/academic/college-01.blend)时会一起移动 | [guoke-cafe.blend](models/dining/guoke-cafe.blend) |
| [怀柔生态系统综合观测研究站](https://wzhongkai.github.io/UCAS-Map-3D/preview.html#field-station)在学园一西侧，独立于学园一和咖啡店 | [field-station.blend](models/academic/field-station.blend) |
| 三食堂、四食堂和拱形玻璃连廊 | [canteens-03-04.blend](models/dining/canteens-03-04.blend) |
| 科学与艺术大楼及荣誉塔 | [science-and-art.blend](models/academic/science-and-art.blend) |
| [国际会议中心](https://wzhongkai.github.io/UCAS-Map-3D/preview.html#conference-center)、[行政办公楼](https://wzhongkai.github.io/UCAS-Map-3D/preview.html#administration)、报告厅和两座客房楼 | [conference-center.blend](models/services/conference-center.blend) |
| [图书馆](https://wzhongkai.github.io/UCAS-Map-3D/preview.html#library)大台阶、[露天内院](https://wzhongkai.github.io/UCAS-Map-3D/preview.html#library-court)及上下层回廊。选中图书馆后可点「走进内院」 | [library.blend](models/academic/library.blend) |
| [教三楼与西实验楼](https://wzhongkai.github.io/UCAS-Map-3D/preview.html#teaching-03)共用一个文件，保留各自的入口 | [teaching-03.blend](models/academic/teaching-03.blend) |
| 体育中心和学生礼堂之间的树池、步道与广场 | [sports-plaza.blend](models/grounds/sports-plaza.blend) |
| 教一楼的门、院内台阶和立面 | [teaching-01.blend](models/academic/teaching-01.blend) |
| 教一北院步道与西侧花园 | [北院步道](models/grounds/teaching-01-court.blend) · [西侧花园](models/grounds/teaching-01-garden.blend) |
| 果壳隧道内的车道、两侧人行道及出入口 | [underpass.blend](models/transport/underpass.blend) |
| 隧道上方公路 | [external-roads.blend](models/transport/external-roads.blend) |

[西区正门](https://wzhongkai.github.io/UCAS-Map-3D/preview.html#main)的校名石两侧各有一条车道和一座人行雨棚。[东区北门](https://wzhongkai.github.io/UCAS-Map-3D/preview.html#east-north)与它隔路相望。西区北一门、北二门和东区西南门的门房、围栏和出入口造型仍需近照核对。

## 一起完善校园

**只想纠错也可以参与。** [新建 Issue](https://github.com/Wzhongkai/UCAS-Map-3D/issues/new)，写清楼名、站在哪里、朝哪个方向看，以及模型和现场的差别。例如「从教三走进教一北院，路应当接左侧上楼的台阶，正前方没有门」。欢迎附上有权分享的照片或标注截图，请先遮挡人脸和车牌。

**参与建模时，一次集中改一个子文件。**

1. 先在 [Issues](https://github.com/Wzhongkai/UCAS-Map-3D/issues) 里认领，避免两个人同时改同一个二进制文件。
2. Fork 仓库后建分支。将新几何放进原来的「模型｜…」集合或它的子集合，保持集合名、文件路径和局部原点。预览相机与灯光放在「预览专用」集合里。
3. 以米为单位，X 向东，Y 近似向北，Z 向上。保留建筑和室外道路的高差。只有调整全局位置或增加新模型时，才需要一起改总布局。
4. 保存子文件，重开总布局，确认接口、标高和贴图正常。提交 Pull Request 时附前后截图和参考依据，标明哪些细节仍是推测。请跳过 `.blend1` 等备份文件。

## 来源与署名

- 仓库保留 [MIT 许可证](LICENSE)。地图、地形、学校标识等第三方内容的来源与许可单列如下。
- 建筑与路网参考 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，数据采用 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。部分未命名附属建筑保留了轮廓编号的末六位。
- 地形参考 [Copernicus DEM](https://registry.opendata.aws/copernicus-dem/)。Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA, all rights reserved.
- 建筑外观与门区参考[设计院雁栖湖校区项目](https://www.adcas.cn/productinfo/3329817.html)、[野外研究站项目](https://www.adcas.cn/productinfo/3329858.html)、[西区校门近景](https://www.bilibili.com/video/BV1ESgz6BEZa/?t=6)及[东区校门视角](https://www.bilibili.com/video/BV1SYQbYeEgZ/?p=2&t=528)。局部高差与尺寸来自目测估计。
- 通用材质与环境光来自 [Poly Haven](https://polyhaven.com/license)（CC0）。校园信息参考[校方导览](https://www.ucas.ac.cn/xxgk/xydy/yqhxq/f2477d57aa1e41158232b989ea7a1518.htm)和[学校标识资源](https://www.ucas.ac.cn/zyxz/317e89147f454990bb5cf8df9724e1d8.htm)。本项目为非官方校园模型。
