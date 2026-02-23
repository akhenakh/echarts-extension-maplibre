import * as echarts from 'echarts';
import maplibregl from 'maplibre-gl';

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
            const container = api.getDom();

            const mapRoot = document.createElement('div');
            mapRoot.style.cssText = 'position:absolute;top:0;left:0;width:100%;height:100%;';
            container.appendChild(mapRoot);

            viewportRoot.style.position = 'absolute';
            viewportRoot.style.top = '0';
            viewportRoot.style.left = '0';
            viewportRoot.style.zIndex = '10';
            container.appendChild(viewportRoot);

            const mapOptions = maplibreModel.get();
            maplibreMap = new maplibregl.Map({
                container: mapRoot,
                style: mapOptions.style || 'https://tiles.openfreemap.org/styles/liberty',
                center: mapOptions.center || [0, 0],
                zoom: mapOptions.zoom || 0,
                pitch: mapOptions.pitch || 0,
                bearing: mapOptions.bearing || 0
            });

            maplibreModel.setMaplibre(maplibreMap);

            viewportRoot.style.pointerEvents = 'none';
            
            const canvas = viewportRoot.querySelector('canvas');
            const mapCanvas = mapRoot.querySelector('canvas');
            
            if (canvas && mapCanvas) {
                canvas.style.pointerEvents = 'auto';

                let isDragging = false;
                let dragStartX = 0;
                let dragStartY = 0;

                canvas.addEventListener('wheel', (e) => {
                    mapCanvas.dispatchEvent(new WheelEvent('wheel', {
                        deltaX: e.deltaX,
                        deltaY: e.deltaY,
                        clientX: e.clientX,
                        clientY: e.clientY,
                        bubbles: true
                    }));
                    e.preventDefault();
                }, { passive: false });

                canvas.addEventListener('mousedown', (e) => {
                    isDragging = true;
                    dragStartX = e.clientX;
                    dragStartY = e.clientY;
                    mapCanvas.dispatchEvent(new MouseEvent('mousedown', {
                        clientX: e.clientX,
                        clientY: e.clientY,
                        button: e.button,
                        bubbles: true
                    }));
                });

                const handleDrag = (e) => {
                    if (isDragging) {
                        mapCanvas.dispatchEvent(new MouseEvent(e.type, {
                            clientX: e.clientX,
                            clientY: e.clientY,
                            button: e.button,
                            buttons: e.buttons,
                            bubbles: true
                        }));
                    }
                };

                document.addEventListener('mousemove', handleDrag);
                document.addEventListener('mouseup', (e) => {
                    handleDrag(e);
                    isDragging = false;
                });

                canvas.addEventListener('click', (e) => {
                    if (Math.abs(e.clientX - dragStartX) > 5 || Math.abs(e.clientY - dragStartY) > 5) {
                        return;
                    }
                    canvas.style.pointerEvents = 'none';
                    const el = document.elementFromPoint(e.clientX, e.clientY);
                    canvas.style.pointerEvents = 'auto';
                    if (el) {
                        el.click();
                    }
                });
            }

            maplibreMap.on('render', () => {
                if (!maplibreMap.isMoving()) return;
                const offsetEl = maplibreMap.getContainer();
                const mapOffset = [
                    -parseInt(offsetEl.style.left, 10) || 0,
                    -parseInt(offsetEl.style.top, 10) || 0
                ];
                maplibreModel.coordinateSystem.setMapOffset(mapOffset);
                maplibreModel.__mapOffset = mapOffset;

                api.dispatchAction({
                    type: 'maplibreRoam',
                    animation: { duration: 0 }
                });
            });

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


echarts.extendComponentModel({
    type: 'maplibre',
    getMaplibre: function () {
        return this.__maplibre;
    },
    setMaplibre: function (maplibreMap) {
        this.__maplibre = maplibreMap;
    },
    defaultOption: {
        style: 'https://tiles.openfreemap.org/styles/liberty',
        center: [0, 0],
        zoom: 1,
        pitch: 0,
        bearing: 0,
        roam: true
    }
});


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


echarts.registerCoordinateSystem('maplibre', MapLibreCoordSys);
echarts.registerAction({
    type: 'maplibreRoam',
    event: 'maplibreRoam',
    update: 'updateLayout'
}, function (payload, ecModel) {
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
