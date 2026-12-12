# 自转表面贴图

[English](./README.md) | 简体中文

- 地球底图来自 [NASA/Goddard Space Flight Center Scientific Visualization Studio 的 Blue Marble](https://svs.gsfc.nasa.gov/2915/)，由 Reto Stöckli（NASA/GSFC）和 NASA Earth Observatory 提供。云层使用 [NASA Blue Marble 云图的透明通道版本](https://github.com/MaxwellLee/physics-lab/blob/main/assets/textures/SOURCES.md)，原始图像由 Reto Stöckli 制作，Robert Simmon 参与图像处理。云层沿经度在重叠区平滑衔接，陆地和海洋保留原始坐标。两层合成为 2048 × 1024 的无损 WebP。
- 月球底图来自 [NASA's Scientific Visualization Studio 的 CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/)，使用 LRO 的 LROC 和 LOLA 数据。保留 4096 × 2048 分辨率，按原月球图标色调转为灰度，保存为无损 WebP。

## 2D 星轨

三个球体均以未修改的高清原图作为正面；零角度直接采样原图。地球、月球的背面用全球贴图补全，色调按原图正面的亮度和各颜色通道校准。太阳向背面转动时使用原图内部的光球纹理作连续投影，日冕和日珥保留在原图上。

Astra 使用斜视银河的透明原图。渲染器将旋臂还原到银盘平面，绕银核旋转后，再投回原来的倾角。工具栏缩略图取自同一张原图。「其他」系列使用独立的三颗紫星图标。

## 3D 星系

3D 视图在本地以 WebGL 2 绘制。透明画布叠在与 Codex 聊天区同色的不透明底层上，星云、日冕和轨道在靠近边缘时淡出。球面、明暗交界与倾斜轨道按同一相机投影计算，地球轨道上的小卫星由程序绘制。

地球、月球的 3D 材质均为 2048 × 1024 的 WebP，经度 0° 位于中央。RGB 取自上面的全球贴图，额外数据存放在无损的 Alpha 通道。解码时关闭颜色空间转换和预乘，以免改变读数。渲染器按需解码每个球体的贴图，2D 仍使用原来的全球贴图。

- `terra-material.webp` 使用 [NASA Earth Observatory 的 Black Marble 2016 全球灰度夜光图](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/)（`BlackMarble_2016_01deg_gray.jpg`）。灰度值缩放到材质分辨率后按 `64 + 0.75 × max(灰度 - 3, 0)` 取整。着色器在夜面叠加灯光，按云量和太阳高度调整亮度。
- `luna-material.webp` 使用 [NASA's Scientific Visualization Studio 的 CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/) 中的 LRO/LOLA 高程数据（`ldem_16_uint.tif`，Ernie Wright）。先将高程还原为相对半径 1737.4 千米的高度，再按 `128 + 12 × 高度（千米）` 取整并限制在 1 到 255 之间。着色器根据地形梯度计算法线，并沿光照方向采样高程，为环形山生成阴影。

太阳使用原图的光球和日珥纹理，叠加程序生成的日冕和磁环。Astra 的旋臂和恒星共用对数螺线与空间投影，前景尘埃层与发光盘面分别投影。星云和「其他」的三颗恒星由着色器生成。底部系列入口沿用原来的缩略图。WebGL 2 不可用时回退到高清静态原图。
