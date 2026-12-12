# Surface maps for globe rotation

English | [简体中文](./README.zh-CN.md)

- The Earth base map uses [NASA Goddard Scientific Visualization Studio's Blue Marble](https://svs.gsfc.nasa.gov/2915/), credited to Reto Stöckli (NASA/GSFC) and NASA Earth Observatory. The cloud layer uses an [alpha-channel version of the NASA Blue Marble cloud map](https://github.com/MaxwellLee/physics-lab/blob/main/assets/textures/SOURCES.md). Reto Stöckli made the original imagery, with image processing by Robert Simmon. The cloud layer blends across the longitude seam, and the land and oceans retain their original coordinates. The two layers are combined into a 2048 × 1024 lossless WebP.
- The Moon map uses [NASA Scientific Visualization Studio's CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/) based on LROC and LOLA data from the Lunar Reconnaissance Orbiter. The lossless WebP retains the 4096 × 2048 resolution and uses grayscale tones matched to the Moon icon.

## 2D orbit

The Sun, Earth, and Moon show the original high-resolution artwork at zero rotation. Global maps fill the back of Earth and the Moon, with brightness and color channels calibrated to the original front images. As the Sun turns, its back uses a continuous projection of the photospheric texture from the interior of the original artwork. The original image supplies the corona and prominences.

Astra uses a transparent portrait of an inclined galaxy. The renderer rotates the arms in the plane of the disk and projects them back at the original viewing angle. The toolbar thumbnail comes from the same portrait. Other uses a separate three-star image.

## 3D galaxy

The 3D renderer draws a transparent WebGL 2 canvas over the active chat background. The sky, corona, and orbital paths fade at the edges. The planets, day-night boundaries, and inclined orbits share a camera projection. The small satellite orbiting Earth is procedural.

The two 2048 × 1024 WebP materials put longitude zero at the center. RGB comes from the global maps above. The lossless alpha channel encodes a separate measurement. Decoding disables color conversion and alpha premultiplication to preserve the stored values.

- `terra-material.webp` uses the [NASA Earth Observatory Black Marble 2016 grayscale map](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/) (`BlackMarble_2016_01deg_gray.jpg`). After scaling, the alpha value is the rounded result of `64 + 0.75 × max(gray − 3, 0)`. Cloud cover and solar elevation modulate lights on the night side.
- `luna-material.webp` uses LRO/LOLA elevation data from [NASA Scientific Visualization Studio's CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/) (`ldem_16_uint.tif`, Ernie Wright). Height in kilometers is relative to a radius of 1737.4 km. The alpha value is the rounded result of `128 + 12 × height`, clamped to 1–255. The shader computes normals from height gradients and samples toward the light to shade craters.

The Sun combines the original photosphere and prominence textures with a procedural corona and magnetic loops. Astra uses a common logarithmic spiral for the stars and arms, with separate projections for the foreground dust and luminous disk. The renderer also generates the nebula and the three stars in Other. If WebGL 2 is unavailable, the view uses the original high-resolution images.
