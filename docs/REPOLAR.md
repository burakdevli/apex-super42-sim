# Açık kaynak depo değerlendirmesi

Kaynak liste: çalışma klasöründeki repo PDF'i (238 depo) ve ek seçimler.

## Kullanılanlar

| Depo | Sürüm | Lisans | Görev | Siteye girer mi |
|---|---|---|---|---|
| [mrdoob/three.js](https://github.com/mrdoob/three.js) | 0.188.0 | MIT | WebGL2 çizim, `BatchedMesh`, `InstancedMesh` | Evet |
| [gkjohnson/three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) | 0.10.1 | MIT | Işın testi hızlandırma | Evet |
| [sgenoud/replicad](https://github.com/sgenoud/replicad) | 1.2.2 | MIT | Parametrik B-rep modelleme | Hayır, derleme anı |
| [replicad-opencascadejs](https://github.com/sgenoud/replicad) | 1.2.1 | LGPL-2.1 | OpenCascade çekirdeği | Hayır, derleme anı |
| [zeux/meshoptimizer](https://github.com/zeux/meshoptimizer) | 1.3.0 | MIT | Ağ sadeleştirme, uzak görünüş ağları | Hayır, derleme anı |
| [vitejs/vite](https://github.com/vitejs/vite) | 8.4.5 | MIT | Paketleme | Hayır |
| [microsoft/TypeScript](https://github.com/microsoft/TypeScript) | 7.1.2 | Apache-2.0 | Tip denetimi | Hayır |
| [vitest-dev/vitest](https://github.com/vitest-dev/vitest) | 5.1.2 | MIT | Birim testi | Hayır |
| [microsoft/playwright](https://github.com/microsoft/playwright) | 1.66.1 | Apache-2.0 | Tarayıcı testi | Hayır |
| [fontsource](https://github.com/fontsource/font-files) | 5.3.1 | OFL-1.1 | Barlow, Barlow Condensed, JetBrains Mono | Evet |

## Değerlendirilip alınmayanlar

| Depo | Gerekçe |
|---|---|
| react-three-fiber, drei | Binlerce ayrı hareket eden parçada React uzlaştırma yükü getirir. Toplu çizim doğrudan Three.js ile daha hızlı. |
| three-bvh-csg, manifold-3d | Torna parçası için genel boolean gereksiz. `r(z, θ)` alanı aynı işi daha hızlı ve ölçülebilir yapar. |
| build123d, CadQuery | Aynı OpenCascade çekirdeği; Python bağımlılığı eklenmesin diye TypeScript karşılığı (`replicad`) seçildi. |
| glTF-Transform | Denendi. Tek dosyalık nicemlenmiş ikili biçim daha az kodla yeterli olduğu için kaldırıldı. |
| rapier | Sıkışma nedeni katı cisim benzetimiyle değil, ölçü ve sensör mantığıyla hesaplanıyor. |
| lygia | Lisansı ticari olmayan kullanımla sınırlı. |

Listedeki yapay zekâ becerileri, eklentiler ve MCP sunucuları bu projeye kurulmadı.
