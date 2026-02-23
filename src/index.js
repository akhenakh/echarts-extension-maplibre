import * as echarts from 'echarts';
import maplibregl from 'maplibre-gl';

/**
 * 1. Define the MapLibre Coordinate System
 */
function MapLibreCoordSys(maplibreMap, api) {
    this._maplibreMap = maplibreMap;
    this.dimensions = ['lng', 'lat'];
    this._mapOffset = [0, 0];
    this._api = api;
}

MapLibreCoordSys.prototype.dimensions = ['lng', 'lat'];

MapLibreCoordSys.prototype.setMapOffset = function (mapOffset) {
    this._mapOffset = mapOffset;
};

MapLibreCoordSys.prototype.getMap = function () {
    return this._maplibreMap;
};

MapLibreCoordSys.prototype.dataToPoint = function (data) {
    // MapLibre project expects an array [lng, lat]
    const px = this._maplibreMap.project(data);
    return [px.x - this._mapOffset[0], px.y - this._mapOffset[1]];
};

MapLibreCoordSys.prototype.pointToData = function (pt) {
    const mapPt = this._maplibreMap.unproject([
        pt[0] + this._mapOffset[0],
        pt[1] + this._mapOffset[1]
    ]);
    return [mapPt.lng, mapPt.lat];
};

MapLibreCoordSys.prototype.getViewRect = function () {
    const api = this._api;
    return new echarts.graphic.BoundingRect(0, 0, api.getWidth(), api.getHeight());
};

MapLibreCoordSys.prototype.getRoamTransform = function () {
    return echarts.matrix.create();
};

MapLibreCoordSys.dimensions = MapLibreCoordSys.prototype.dimensions;

MapLibreCoordSys.create = function (ecModel, api) {
    let maplibreCoordSys;

    ecModel.eachComponent('maplibre', function (maplibreModel) {
        const viewportRoot = api.getZr().painter.getViewportRoot();
        let maplibreMap = maplibreModel.getMaplibre();

        if (!maplibreMap) {
            // FIX 1: Establish a CSS stacking context on the ECharts viewport
            // so our negative z-index map doesn't hide behind the webpage background.
            viewportRoot.style.position = 'relative';
            viewportRoot.style.zIndex = '1';

            // Create a div for the map behind the ECharts canvas
            const mapRoot = document.createElement('div');
            mapRoot.style.cssText = 'position:absolute;top:0;left:0;right:0;bottom:0;z-index:-1;';
            viewportRoot.appendChild(mapRoot);

            // Allow mouse events to pass through the ECharts canvas to the MapLibre map
            viewportRoot.style.pointerEvents = 'none';
            mapRoot.style.pointerEvents = 'auto'; 
            Array.from(viewportRoot.children).forEach(child => {
                if (child !== mapRoot) {
                    child.style.pointerEvents = 'none'; 
                }
            });

            // Initialize MapLibre
            const mapOptions = maplibreModel.get();
            maplibreMap = new maplibregl.Map({
                container: mapRoot,
                style: mapOptions.style || 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
                center: mapOptions.center || [0, 0],
                zoom: mapOptions.zoom || 0,
                pitch: mapOptions.pitch || 0,
                bearing: mapOptions.bearing || 0
            });

            maplibreModel.setMaplibre(maplibreMap);

            const moveHandler = () => {
                const offsetEl = maplibreMap.getContainer();
                const offsetElStyle = offsetEl.style;
                const mapOffset = [
                    -parseInt(offsetElStyle.left, 10) || 0,
                    -parseInt(offsetElStyle.top, 10) || 0
                ];
                maplibreModel.coordinateSystem.setMapOffset(mapOffset);
                maplibreModel.__mapOffset = mapOffset;

                api.dispatchAction({
                    type: 'maplibreRoam',
                    animation: { duration: 0 }
                });
            };

            maplibreMap.on('render', moveHandler);

            // FIX 2: Ensure MapLibre gets the correct container size and ECharts re-draws the dots.
            setTimeout(() => {
                maplibreMap.resize();
                api.dispatchAction({ type: 'maplibreRoam' });
            }, 100);
        }

        maplibreCoordSys = new MapLibreCoordSys(maplibreMap, api);
        maplibreCoordSys.setMapOffset(maplibreModel.__mapOffset || [0, 0]);
        maplibreModel.coordinateSystem = maplibreCoordSys;
    });

    if (!maplibreCoordSys) return;

    ecModel.eachSeries(function (seriesModel) {
        if (seriesModel.get('coordinateSystem') === 'maplibre') {
            seriesModel.coordinateSystem = maplibreCoordSys;
        }
    });
};


/**
 * 2. Define the Component Model
 */
echarts.extendComponentModel({
    type: 'maplibre',
    getMaplibre: function () {
        return this.__maplibre;
    },
    setMaplibre: function (maplibreMap) {
        this.__maplibre = maplibreMap;
    },
    defaultOption: {
        style: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
        center: [0, 0],
        zoom: 1,
        pitch: 0,
        bearing: 0,
        roam: true
    }
});


/**
 * 3. Define the Component View
 */
echarts.extendComponentView({
    type: 'maplibre',
    render: function (maplibreModel, ecModel, api) {
        const maplibreMap = maplibreModel.getMaplibre();
        if (!maplibreMap) return;

        const viewportRoot = api.getZr().painter.getViewportRoot();
        const mapOffset = [
            parseFloat(viewportRoot.style.left) || 0,
            parseFloat(viewportRoot.style.top) || 0
        ];
        maplibreModel.__mapOffset = mapOffset;

        if (maplibreModel.get('roam') === false) {
            maplibreMap.scrollZoom.disable();
            maplibreMap.dragPan.disable();
            maplibreMap.dragRotate.disable();
            maplibreMap.keyboard.disable();
            maplibreMap.doubleClickZoom.disable();
            maplibreMap.touchZoomRotate.disable();
        } else {
            maplibreMap.scrollZoom.enable();
            maplibreMap.dragPan.enable();
            maplibreMap.dragRotate.enable();
            maplibreMap.keyboard.enable();
            maplibreMap.doubleClickZoom.enable();
            maplibreMap.touchZoomRotate.enable();
        }
    }
});


/**
 * 4. Register Plugin with ECharts
 */
echarts.registerCoordinateSystem('maplibre', MapLibreCoordSys);
echarts.registerAction({
    type: 'maplibreRoam',
    event: 'maplibreRoam',
    update: 'updateLayout'
}, function (payload, ecModel) {
    // FIX 3: Update the ECharts model so data points stay accurate when you use myChart.setOption() later
    ecModel.eachComponent('maplibre', function (maplibreModel) {
        const maplibreMap = maplibreModel.getMaplibre();
        if (maplibreMap) {
            const center = maplibreMap.getCenter();
            const option = maplibreModel.option;
            option.center = [center.lng, center.lat];
            option.zoom = maplibreMap.getZoom();
            option.pitch = maplibreMap.getPitch();
            option.bearing = maplibreMap.getBearing();
        }
    });
});

export const version = '1.0.0';
