import * as echarts from 'echarts';
import 'maplibre-gl/dist/maplibre-gl.css';
import '../src/index.js'; // Import the plugin to register it

const chartDOM = document.getElementById('chart-container');
const myChart = echarts.init(chartDOM);

const option = {
    maplibre: {
        // Use a high quality free basemap instead of the grey demotiles
        style: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
        center: [-74.006, 40.7128], 
        zoom: 3,
        roam: true
    },
    series: [
        {
            name: 'Locations',
            type: 'effectScatter',
            coordinateSystem: 'maplibre',
            data: [
                { name: 'New York', value: [-74.006, 40.7128, 100] },
                { name: 'London', value: [-0.1276, 51.5072, 50] }
            ],
            symbolSize: function (val) {
                return val[2] / 5;
            },
            itemStyle: { color: 'red' },
            label: { show: true, formatter: '{b}', position: 'right' }
        }
    ]
};

myChart.setOption(option);
