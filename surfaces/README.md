# Surface maps for globe rotation

English | [简体中文](./README.zh-CN.md)

- The Earth base map uses [NASA Goddard Scientific Visualization Studio's Blue Marble](https://svs.gsfc.nasa.gov/2915/), credited to Reto Stöckli (NASA/GSFC) and NASA Earth Observatory. The cloud layer uses an [alpha-channel version of the NASA Blue Marble cloud map](https://github.com/MaxwellLee/physics-lab/blob/main/assets/textures/SOURCES.md). Reto Stöckli made the original imagery, with image processing by Robert Simmon. The cloud layer blends across the longitude seam, and the land and oceans retain their original coordinates. The two layers are combined into a 2048 × 1024 lossless WebP.
- The Moon map uses [NASA Scientific Visualization Studio's CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/) based on LROC and LOLA data from the Lunar Reconnaissance Orbiter. The lossless WebP retains the 4096 × 2048 resolution and uses grayscale tones matched to the Moon icon.

The Sun, Earth, and Moon show the original high-resolution artwork at zero rotation. Global maps fill the back of Earth and the Moon, with brightness and color channels calibrated to the original front images. As the Sun turns, its back uses a continuous projection of the photospheric texture from the interior of the original artwork. The original image supplies the corona and prominences.

Astra uses a transparent portrait of an inclined galaxy. The renderer rotates the arms in the plane of the disk and projects them back at the original viewing angle. The toolbar thumbnail comes from the same portrait. Other uses a separate three-star image.
