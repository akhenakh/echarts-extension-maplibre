import * as echarts from 'echarts';
import 'maplibre-gl/dist/maplibre-gl.css';
import '../src/index.js';

const chartDOM = document.getElementById('chart-container');
const myChart = echarts.init(chartDOM);

const option = {
    tooltip: {
        trigger: 'item',
        formatter: function(params) {
            const data = params.data;
            return `<strong>${data.name}</strong><br/>
                    Longitude: ${data.value[0].toFixed(4)}<br/>
                    Latitude: ${data.value[1].toFixed(4)}<br/>
                    Value: ${data.value[2]}`;
        }
    },
    maplibre: {
        style: 'https://tiles.openfreemap.org/styles/liberty',
        center: [13.388, 52.517],
        zoom: 10,
        roam: true
    },
    series: [
        {
            name: 'Locations',
            type: 'effectScatter',
            coordinateSystem: 'maplibre',
            data: [
                { name: 'Berlin', value: [13.388, 52.517, 100] },
                { name: 'Potsdam', value: [13.0656, 52.4009, 50] }
            ],
            symbolSize: function (val) {
                return val[2] / 5;
            },
            itemStyle: { color: '#e74c3c' },
            label: { show: true, formatter: '{b}', position: 'right' }
        }
    ]
};

myChart.setOption(option);
