# echarts-extension-maplibre

A MapLibre GL JS extension for Apache ECharts. Visualize data with scatter, lines, heatmaps, and more on MapLibre maps.

## Install

```bash
npm install echarts-extension-maplibre
```

## Usage

```js
import * as echarts from 'echarts';
import 'maplibre-gl/dist/maplibre-gl.css';
import 'echarts-extension-maplibre';

const chart = echarts.init(document.getElementById('chart'));

chart.setOption({
  maplibre: {
    style: 'https://tiles.openfreemap.org/styles/liberty',
    center: [0, 0],
    zoom: 1
  },
  series: [{
    type: 'scatter',
    coordinateSystem: 'maplibre',
    data: [
      { name: 'Location', value: [13.388, 52.517] }
    ]
  }]
});
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| style | string | OpenFreeMap liberty | MapLibre style URL |
| center | [number, number] | [0, 0] | Initial center [lng, lat] |
| zoom | number | 1 | Initial zoom level |
| pitch | number | 0 | Map pitch |
| bearing | number | 0 | Map bearing |
| roam | boolean | true | Enable map interaction |

## License

MIT
