# 自转表面贴图

[English](./README.md) | 简体中文

- 地球底图来自 [NASA/Goddard Space Flight Center Scientific Visualization Studio 的 Blue Marble](https://svs.gsfc.nasa.gov/2915/)，由 Reto Stöckli（NASA/GSFC）和 NASA Earth Observatory 提供。云层使用 [NASA Blue Marble 云图的透明通道版本](https://github.com/MaxwellLee/physics-lab/blob/main/assets/textures/SOURCES.md)，原始图像由 Reto Stöckli 制作，Robert Simmon 参与图像处理。云层沿经度在重叠区平滑衔接，陆地和海洋保留原始坐标。两层合成为 2048 × 1024 的无损 WebP。
- 月球底图来自 [NASA's Scientific Visualization Studio 的 CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/)，使用 LRO 的 LROC 和 LOLA 数据。保留 4096 × 2048 分辨率，按原月球图标色调转为灰度，保存为无损 WebP。

三个球体均以未修改的高清原图作为正面；零角度直接采样原图。地球、月球的背面用全球贴图补全，色调按原图正面的亮度和各颜色通道校准。太阳向背面转动时使用原图内部的光球纹理作连续投影，日冕和日珥保留在原图上。

Astra 使用斜视银河的透明原图。渲染器将旋臂还原到银盘平面，绕银核旋转后，再投回原来的倾角。工具栏缩略图取自同一张原图。「其他」系列使用独立的三颗紫星图标。
