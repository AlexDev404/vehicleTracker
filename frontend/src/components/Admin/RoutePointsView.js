// frontend/src/components/Admin/RoutePointsView.js

import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-draw/dist/leaflet.draw.css';

// Component to handle map clicks
const MapClickHandler = ({ onLocationSelect }) => {
  useMapEvents({
    click: (e) => {
      const { lat, lng } = e.latlng;
      onLocationSelect(lat.toFixed(6), lng.toFixed(6));
    }
  });
  return null;
};

const RoutePointsView = () => {
  const [routePoints, setRoutePoints] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingPoint, setEditingPoint] = useState(null);
  const [filterRoute, setFilterRoute] = useState('');
  const [filterType, setFilterType] = useState('');
  const [showRouteForm, setShowRouteForm] = useState(false);
  const [selectedPoints, setSelectedPoints] = useState(new Set());
  const [showBulkAssignForm, setShowBulkAssignForm] = useState(false);
  const [bulkAssignRouteId, setBulkAssignRouteId] = useState('');
  const [routeFormData, setRouteFormData] = useState({
    name: '',
    description: '',
    route_id: '',
    interval_miles: 1,
    is_stop: false,
    is_active: true
  });
  const [drawnLine, setDrawnLine] = useState(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [previewPoints, setPreviewPoints] = useState([]);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    latitude: '',
    longitude: '',
    route_id: '',
    sequence_number: 0,
    point_type: 'waypoint',
    is_stop: false,
    is_active: true
  });

  // Fetch available routes
  const fetchRoutes = async () => {
    try {
      const response = await fetch(
        'https://rideya.bz/api/admin/route-definitions',
        {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
          }
        }
      );

      if (response.ok) {
        const data = await response.json();
        // console.log('Routes data from API:', data); // DEBUG: Check the structure
        // console.log('First route:', data[0]); // DEBUG: Check first route structure
        setRoutes(data);
      } else {
        console.error('Failed to fetch routes');
      }
    } catch (error) {
      console.error('Error fetching routes:', error);
    }
  };

  // Fetch route points
  const fetchRoutePoints = async () => {
    try {
      setLoading(true);

      // Build query parameters
      const params = new URLSearchParams();
      if (filterRoute && filterRoute !== 'unassigned') {
        params.append('route_id', filterRoute);
      }
      if (filterType) params.append('point_type', filterType);

      const response = await fetch(
        `https://rideya.bz/api/route-points?${params.toString()}`,
        {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
          }
        }
      );

      if (response.ok) {
        let data = await response.json();

        // Filter for unassigned points if needed
        if (filterRoute === 'unassigned') {
          data = data.filter(point => !point.route_id || point.route_id === '');
        }

        setRoutePoints(data);
      } else {
        throw new Error('Failed to fetch route points');
      }
    } catch (error) {
      console.error('Error fetching route points:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Create or update route point
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const url = editingPoint
        ? `https://rideya.bz/api/route-points/${editingPoint.id}`
        : 'https://rideya.bz/api/route-points';

      const method = editingPoint ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
        },
        body: JSON.stringify({
          ...formData,
          latitude: parseFloat(formData.latitude),
          longitude: parseFloat(formData.longitude),
          sequence_number: parseInt(formData.sequence_number)
        })
      });

      if (response.ok) {
        await fetchRoutePoints();
        handleCloseForm();
        setError(null);
      } else {
        const errorData = await response.text();
        throw new Error(errorData || 'Failed to save route point');
      }
    } catch (error) {
      console.error('Error saving route point:', error);
      setError(error.message);
    }
  };

  // Delete route point
  const handleDelete = async (pointId) => {
    if (!window.confirm('Are you sure you want to delete this route point?')) return;

    try {
      const response = await fetch(
        `https://rideya.bz/api/route-points/${pointId}`,
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
          }
        }
      );

      if (response.ok) {
        await fetchRoutePoints();
        setError(null);
      } else {
        throw new Error('Failed to delete route point');
      }
    } catch (error) {
      console.error('Error deleting route point:', error);
      setError(error.message);
    }
  };

  // Toggle active status
  const handleToggleActive = async (pointId) => {
    try {
      const response = await fetch(
        `https://rideya.bz/api/route-points/${pointId}/toggle-active`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
          }
        }
      );

      if (response.ok) {
        await fetchRoutePoints();
        setError(null);
      } else {
        throw new Error('Failed to toggle route point status');
      }
    } catch (error) {
      console.error('Error toggling route point status:', error);
      setError(error.message);
    }
  };

  // Handle form reset
  const handleCloseForm = () => {
    setShowCreateForm(false);
    setEditingPoint(null);
    setFormData({
      name: '',
      description: '',
      latitude: '',
      longitude: '',
      route_id: '',
      sequence_number: 0,
      point_type: 'waypoint',
      is_stop: false,
      is_active: true
    });
  };

  // Handle edit
  const handleEdit = (point) => {
    setEditingPoint(point);
    setFormData({
      name: point.name,
      description: point.description || '',
      latitude: point.latitude.toString(),
      longitude: point.longitude.toString(),
      route_id: point.route_id || '',
      sequence_number: point.sequence_number,
      point_type: point.point_type,
      is_stop: point.is_stop,
      is_active: point.is_active
    });
    setShowCreateForm(true);
  };

  // Get current location
  const handleGetCurrentLocation = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setFormData(prev => ({
            ...prev,
            latitude: position.coords.latitude.toFixed(6),
            longitude: position.coords.longitude.toFixed(6)
          }));
        },
        (error) => {
          console.error('Error getting location:', error);
          alert('Could not get your current location. Please enter coordinates manually.');
        }
      );
    } else {
      alert('Geolocation is not supported by this browser.');
    }
  };

  // Handle map location selection
  const handleMapLocationSelect = (lat, lng) => {
    setFormData(prev => ({
      ...prev,
      latitude: lat,
      longitude: lng
    }));
  };

  ///////////////////////////////// Bulk Selection Functions
  // Toggle individual point selection
  const handleTogglePointSelection = (pointId) => {
    const newSelected = new Set(selectedPoints);
    if (newSelected.has(pointId)) {
      newSelected.delete(pointId);
    } else {
      newSelected.add(pointId);
    }
    setSelectedPoints(newSelected);
  };

  // Select all visible points
  const handleSelectAll = () => {
    if (selectedPoints.size === routePoints.length) {
      // Deselect all
      setSelectedPoints(new Set());
    } else {
      // Select all visible points
      setSelectedPoints(new Set(routePoints.map(p => p.id)));
    }
  };

  // Bulk assign selected points to a route
  const handleBulkAssignToRoute = async () => {
    if (selectedPoints.size === 0) {
      setError('No points selected');
      return;
    }

    if (!bulkAssignRouteId) {
      setError('Please select a route');
      return;
    }

    if (!window.confirm(`Assign ${selectedPoints.size} route points to the selected route?`)) {
      return;
    }

    try {
      setLoading(true);
      let successCount = 0;
      let failCount = 0;

      for (const pointId of selectedPoints) {
        const point = routePoints.find(p => p.id === pointId);
        if (!point) continue;

        try {
          const response = await fetch(`https://rideya.bz/api/route-points/${pointId}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
            },
            body: JSON.stringify({
              ...point,
              route_id: bulkAssignRouteId
            })
          });

          if (response.ok) {
            successCount++;
          } else {
            failCount++;
          }
        } catch (err) {
          console.error(`Failed to update point ${pointId}:`, err);
          failCount++;
        }
      }

      // Refresh the list
      await fetchRoutePoints();

      // Clear selection
      setSelectedPoints(new Set());
      setShowBulkAssignForm(false);
      setBulkAssignRouteId('');

      if (failCount === 0) {
        alert(`✅ Successfully assigned ${successCount} route points!`);
      } else {
        alert(`⚠️ Assigned ${successCount} points. ${failCount} failed.`);
      }

      setError(null);
    } catch (error) {
      console.error('Error in bulk assignment:', error);
      setError('Failed to assign route points: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  ///////////////////////////////// Route Creation 
  // Handle route form close
  const handleCloseRouteForm = () => {
    setShowRouteForm(false);
    setRouteFormData({
      name: '',
      description: '',
      route_id: '',
      interval_miles: 1,
      is_stop: false,
      is_active: true
    });
    setDrawnLine(null);
    setIsDrawing(false);
  };

  // Handle route form submission (placeholder for now)
  // Handle route form submission
  // Handle route form submission
  const handleRouteSubmit = async (e) => {
    e.preventDefault();

    if (!drawnLine || drawnLine.length === 0) {
      setError('Please draw a route on the map first');
      return;
    }

    if (!routeFormData.name.trim()) {
      setError('Route name prefix is required');
      return;
    }

    // Generate points for confirmation
    const generatedPoints = generateRoutePoints(drawnLine, routeFormData.interval_miles);

    if (generatedPoints.length === 0) {
      setError('No points could be generated from the drawn route');
      return;
    }

    // Show confirmation dialog
    const routeDistance = calculateRouteDistance(drawnLine);
    const selectedRoute = routes.find(r => r.id === routeFormData.route_id);
    const routeName = selectedRoute ? selectedRoute.name : routeFormData.name;

    const confirmMessage = `
      📊 Route Summary:
      - Route Name: ${routeName}
      - Total Distance: ${routeDistance.toFixed(1)} miles
      - Interval: ${routeFormData.interval_miles} miles
      - Points to Create: ${generatedPoints.length}
      - Segments: ${drawnLine.length}

      This will create ${generatedPoints.length} new route points in the database.

      Continue?`;

    if (!confirm(confirmMessage)) {
      return;
    }

    // console.log('Selected route from dropdown:', routeFormData.route_id); // This will be the MongoDB _id
    // console.log('Selected route object:', selectedRoute);

    try {
      setLoading(true);
      setError(null);

      // Get current highest sequence number for the selected route
      let maxSequenceNumber = 0;
      if (routeFormData.route_id) {
        const routePoints = await fetch(
          `https://rideya.bz/api/route-points?route_id=${routeFormData.route_id}`,
          {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
            }
          }
        );
        if (routePoints.ok) {
          const existingPoints = await routePoints.json();
          maxSequenceNumber = Math.max(0, ...existingPoints.map(p => p.sequence_number || 0));
        }
      }
      // console.log('Existing route points for debugging:', routePoints.filter(p => p.route_id));

      // Create all points
      const createdPoints = [];
      for (let i = 0; i < generatedPoints.length; i++) {
        const point = generatedPoints[i];

        const pointData = {
          name: `${routeName} Point ${point.pointNumber}`,
          description: routeFormData.description || `Auto-generated point at ${point.distance.toFixed(1)} miles`,
          latitude: point.latitude,
          longitude: point.longitude,
          route_id: routeFormData.route_id || '',
          sequence_number: maxSequenceNumber + point.pointNumber,
          point_type: 'waypoint',
          is_stop: false,
          is_active: true
        };

        const response = await fetch('https://rideya.bz/api/route-points', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('adminToken')}`
          },
          body: JSON.stringify(pointData)
        });

        if (response.ok) {
          const createdPoint = await response.json();
          createdPoints.push(createdPoint);
        } else {
          throw new Error(`Failed to create point: ${pointData.name}`);
        }
      }

      // if (selectedRoute && selectedRoute.waypoints) {
      // console.log('Route waypoints:', selectedRoute.waypoints.slice(0, 3)); // Show first 3 waypoints
      // console.log('Sample waypoint route_point_id:', selectedRoute.waypoints[0]?.route_point_id);
      // }

      // Success! Close form and refresh data
      handleCloseRouteForm();
      await fetchRoutePoints();

      // Show success message
      alert(`✅ Success! Created ${createdPoints.length} route points along ${routeDistance.toFixed(1)} miles!`);

    } catch (error) {
      console.error('Error creating route points:', error);
      setError(error.message || 'Failed to create route points');
    } finally {
      setLoading(false);
    }
  };

  // Custom Route Drawing Component
  // Enhanced Route Drawing Component with Preview
  const RouteDrawingMap = ({ onLineComplete, drawnLine, onClearLine, previewPoints, intervalMiles }) => {
    const [currentSegment, setCurrentSegment] = useState([]);
    const [allSegments, setAllSegments] = useState([]);
    const [isDrawing, setIsDrawing] = useState(false);
    const [showPreview, setShowPreview] = useState(false);
    const [selectedPointIndex, setSelectedPointIndex] = useState(null);
    const [deleteMode, setDeleteMode] = useState(false);
    const mapRef = useRef(null);

    // Handle map clicks for drawing
    const MapClickHandler = () => {
      useMapEvents({
        click: (e) => {
          if (!isDrawing) return;

          const newPoint = [e.latlng.lat, e.latlng.lng];
          setCurrentSegment(prev => [...prev, newPoint]);
        },
        dblclick: (e) => {
          if (!isDrawing || currentSegment.length < 2) return;

          // Finish current segment
          const newSegment = [...currentSegment];
          setAllSegments(prev => [...prev, newSegment]);
          setCurrentSegment([]);

          // Update parent component with complete line
          const completeRoute = [...allSegments, newSegment];
          onLineComplete(completeRoute);
        }
      });
      return null;
    };

    const handleStartDrawing = () => {
      setIsDrawing(true);
      setCurrentSegment([]);
      setShowPreview(false);
    };

    const handleEndDrawing = () => {
      setIsDrawing(false);
      if (currentSegment.length >= 2) {
        const newSegments = [...allSegments, currentSegment];
        setAllSegments(newSegments);
        setCurrentSegment([]);
        onLineComplete(newSegments);
      }
    };

    const handleClearAll = () => {
      setIsDrawing(false);
      setCurrentSegment([]);
      setAllSegments([]);
      setShowPreview(false);
      setSelectedPointIndex(null);
      setDeleteMode(false);
      onClearLine();
    };

    const handleToggleDeleteMode = () => {
      setDeleteMode(!deleteMode);
      setSelectedPointIndex(null);
      setShowPreview(false);
    };

    const handleContinueDrawing = () => {
      if (allSegments.length > 0) {
        const lastSegment = allSegments[allSegments.length - 1];
        const lastPoint = lastSegment[lastSegment.length - 1];
        setCurrentSegment([lastPoint]);
        setIsDrawing(true);
        setShowPreview(false);
      }
    };

    const handleTogglePreview = () => {
      setShowPreview(!showPreview);
    };

    const handleRemovePoint = (segmentIndex, pointIndex) => {
      const newSegments = [...allSegments];

      // Remove the point from the segment
      newSegments[segmentIndex].splice(pointIndex, 1);

      // If segment now has less than 2 points, remove the entire segment
      if (newSegments[segmentIndex].length < 2) {
        newSegments.splice(segmentIndex, 1);
      }

      setAllSegments(newSegments);
      setSelectedPointIndex(null);

      // Update parent component with modified route
      if (newSegments.length > 0) {
        onLineComplete(newSegments);
      } else {
        onClearLine();
      }
    };

    const routeDistance = allSegments.length > 0 ? calculateRouteDistance(allSegments) : 0;
    const canPreview = allSegments.length > 0 && !isDrawing && intervalMiles > 0;


    return (
      <div className="space-y-3">
        {/* Drawing Controls */}
        <div className="flex flex-wrap gap-2 p-3 bg-gray-50 rounded-lg">
          <button
            type="button"
            onClick={handleStartDrawing}
            disabled={isDrawing}
            className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400 text-sm"
          >
            🎯 Start Drawing
          </button>

          <button
            type="button"
            onClick={handleEndDrawing}
            disabled={!isDrawing || currentSegment.length < 2}
            className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 disabled:bg-gray-400 text-sm"
          >
            ✅ End Current Segment
          </button>

          <button
            type="button"
            onClick={handleContinueDrawing}
            disabled={isDrawing || allSegments.length === 0}
            className="px-3 py-1 bg-yellow-600 text-white rounded hover:bg-yellow-700 disabled:bg-gray-400 text-sm"
          >
            ➕ Continue Route
          </button>

          <button
            type="button"
            onClick={handleTogglePreview}
            disabled={!canPreview}
            className="px-3 py-1 bg-purple-600 text-white rounded hover:bg-purple-700 disabled:bg-gray-400 text-sm"
          >
            👁️ {showPreview ? 'Hide' : 'Preview Points'}
          </button>

          <button
            type="button"
            onClick={handleToggleDeleteMode}
            disabled={allSegments.length === 0 || isDrawing}
            className={`px-3 py-1 text-white rounded text-sm ${
              deleteMode
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-orange-600 hover:bg-orange-700'
            } disabled:bg-gray-400`}
          >
            {deleteMode ? '✅ Exit Delete Mode' : '🗑️ Delete Points Mode'}
          </button>

          {selectedPointIndex && (
            <button
              type="button"
              onClick={() => {
                const [segmentIndex, pointIndex] = selectedPointIndex.split('-').map(Number);
                handleRemovePoint(segmentIndex, pointIndex);
              }}
              className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 text-sm"
            >
              🗑️ Remove Selected Point
            </button>
          )}

          <button
            type="button"
            onClick={handleClearAll}
            className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 text-sm"
          >
            🗑️ Clear All
          </button>
        </div>

        {/* Instructions */}
        <div className={`text-sm p-2 rounded ${
          deleteMode ? 'text-red-700 bg-red-50 border border-red-200' : 'text-gray-600 bg-blue-50'
        }`}>
          <strong>Instructions:</strong>
          {!isDrawing && allSegments.length === 0 && " Click 'Start Drawing' to begin creating your route."}
          {isDrawing && " Click points along the road. Double-click to finish this segment."}
          {deleteMode && " 🗑️ DELETE MODE: Click any route point to remove it instantly."}
          {!isDrawing && allSegments.length > 0 && !deleteMode && (
            <span>
              {" "}Route complete! Use 'Delete Points Mode' to remove unwanted points, or 'Preview Points' to see where route points will be created.
            </span>
          )}
        </div>

        {/* Route Summary */}
        {allSegments.length > 0 && (
          <div className={`text-sm p-2 rounded ${
            deleteMode ? 'text-red-700 bg-red-50 border border-red-200' : 'text-gray-700 bg-green-50'
          }`}>
            {deleteMode ? '🗑️ DELETE MODE' : '✅ Route:'} {allSegments.length} segment(s), {routeDistance.toFixed(1)} miles total
            {deleteMode && (
              <span className="ml-2 font-medium">• Click any red point to remove it</span>
            )}
            {!deleteMode && previewPoints && previewPoints.length > 0 && (
              <span className="ml-2">• Will create {previewPoints.length} points</span>
            )}
          </div>
        )}

        {/* Map */}
        <div className="border rounded-lg overflow-hidden" style={{ height: '500px' }}>
          <MapContainer
            center={[17.5059, -88.1966]} // Belize City
            zoom={13}
            style={{ height: '100%', width: '100%' }}
            ref={mapRef}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            />

            <MapClickHandler />

            {/* Render completed segments */}
            {allSegments.map((segment, index) => (
              <Polyline
                key={`segment-${index}`}
                positions={segment}
                pathOptions={{
                  color: '#22c55e',
                  weight: 4,
                  opacity: 0.8
                }}
              />
            ))}

            {/* Render current segment being drawn */}
            {currentSegment.length > 1 && (
              <Polyline
                positions={currentSegment}
                pathOptions={{
                  color: '#3b82f6',
                  weight: 4,
                  opacity: 0.6,
                  dashArray: '10, 10'
                }}
              />
            )}

            {/* Show clickable markers for completed segments */}
            {allSegments.map((segment, segmentIndex) =>
              segment.map((point, pointIndex) => {
                const pointKey = `${segmentIndex}-${pointIndex}`;
                const isSelected = selectedPointIndex === pointKey;

                // In delete mode, show red markers, otherwise green
                const backgroundColor = deleteMode ? '#ef4444' : (isSelected ? '#ef4444' : '#22c55e');
                const markerSize = deleteMode ? 14 : 12;

                return (
                  <Marker
                    key={`segment-${segmentIndex}-point-${pointIndex}-${deleteMode}-${isSelected}`}
                    position={point}
                    icon={L.divIcon({
                      html: `<div style="
                        background: ${backgroundColor};
                        width: ${markerSize}px;
                        height: ${markerSize}px;
                        border-radius: 50%;
                        border: 2px solid white;
                        cursor: ${deleteMode ? 'crosshair' : 'pointer'};
                        box-shadow: 0 2px 4px rgba(0,0,0,0.3);
                        ${deleteMode ? 'animation: pulse 2s infinite;' : ''}
                      "></div>
                      ${deleteMode ? '<style>@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }</style>' : ''}`,
                      className: `route-point-marker ${deleteMode ? 'delete-mode' : ''} ${isSelected ? 'selected' : ''}`,
                      iconSize: [markerSize, markerSize],
                      iconAnchor: [markerSize/2, markerSize/2]
                    })}
                    eventHandlers={{
                      click: (e) => {
                        e.originalEvent.stopPropagation();
                        if (deleteMode) {
                          // In delete mode, immediately remove the point
                          handleRemovePoint(segmentIndex, pointIndex);
                        } else {
                          // Normal mode: select/deselect behavior
                          if (selectedPointIndex === pointKey) {
                            setSelectedPointIndex(null);
                          } else {
                            setSelectedPointIndex(pointKey);
                          }
                        }
                      }
                    }}
                  >
                    <Popup>
                      <div className="text-sm">
                        <strong>Route Point {pointIndex + 1}</strong><br />
                        Segment: {segmentIndex + 1}<br />
                        Lat: {point[0].toFixed(6)}<br />
                        Lng: {point[1].toFixed(6)}<br />
                        <div className="mt-1 text-xs text-gray-500">
                          {deleteMode ? 'DELETE MODE: Click to remove' :
                           isSelected ? 'Status: Selected' : 'Status: Normal'}
                        </div>
                        <button
                          onClick={() => handleRemovePoint(segmentIndex, pointIndex)}
                          className="mt-2 px-2 py-1 bg-red-500 text-white text-xs rounded hover:bg-red-600"
                        >
                          🗑️ Remove Point
                        </button>
                      </div>
                    </Popup>
                  </Marker>
                );
              })
            )}

            {/* Show markers for current segment points */}
            {currentSegment.map((point, index) => (
              <Marker
                key={`current-${index}`}
                position={point}
                icon={L.divIcon({
                  html: `<div style="background: #3b82f6; width: 8px; height: 8px; border-radius: 50%; border: 2px solid white;"></div>`,
                  className: 'custom-point-marker',
                  iconSize: [8, 8],
                  iconAnchor: [4, 4]
                })}
              />
            ))}

            {/* Show preview points when enabled */}
            {showPreview && previewPoints && previewPoints.map((point, index) => (
              <Marker
                key={`preview-${index}`}
                position={[point.latitude, point.longitude]}
                icon={L.divIcon({
                  html: `<div style="
                  background: #ec4899; 
                  color: white; 
                  width: 20px; 
                  height: 20px; 
                  border-radius: 50%; 
                  border: 2px solid white;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  font-size: 10px;
                  font-weight: bold;
                  box-shadow: 0 2px 4px rgba(0,0,0,0.3);
                ">${point.pointNumber}</div>`,
                  className: 'preview-point-marker',
                  iconSize: [20, 20],
                  iconAnchor: [10, 10]
                })}
              >
                <Popup>
                  <div className="text-sm">
                    <strong>Point {point.pointNumber}</strong><br />
                    Distance: {point.distance.toFixed(1)} miles<br />
                    Lat: {point.latitude.toFixed(6)}<br />
                    Lng: {point.longitude.toFixed(6)}
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </div>
    );
  };

  // Haversine formula for calculating distance between two lat/lng points
  const calculateDistance = (lat1, lng1, lat2, lng2) => {
    const R = 3959; // Earth's radius in miles
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in miles
  };

  // Calculate total distance of a route (all segments)
  const calculateRouteDistance = (segments) => {
    let totalDistance = 0;

    segments.forEach(segment => {
      for (let i = 0; i < segment.length - 1; i++) {
        const [lat1, lng1] = segment[i];
        const [lat2, lng2] = segment[i + 1];
        totalDistance += calculateDistance(lat1, lng1, lat2, lng2);
      }
    });

    return totalDistance;
  };

  // Generate points at specified intervals along the route
  const generateRoutePoints = (segments, intervalMiles) => {
    const points = [];
    let currentDistance = 0;
    let nextPointDistance = intervalMiles;
    let pointCounter = 1;

    // Always add the starting point
    if (segments.length > 0 && segments[0].length > 0) {
      const [startLat, startLng] = segments[0][0];
      points.push({
        latitude: startLat,
        longitude: startLng,
        distance: 0,
        pointNumber: pointCounter++
      });
    }

    segments.forEach(segment => {
      for (let i = 0; i < segment.length - 1; i++) {
        const [lat1, lng1] = segment[i];
        const [lat2, lng2] = segment[i + 1];
        const segmentDistance = calculateDistance(lat1, lng1, lat2, lng2);

        // Check if we need to place points along this segment
        while (currentDistance + segmentDistance >= nextPointDistance) {
          // Calculate how far along this segment the point should be
          const distanceAlongSegment = nextPointDistance - currentDistance;
          const ratio = distanceAlongSegment / segmentDistance;

          // Interpolate the coordinates
          const pointLat = lat1 + (lat2 - lat1) * ratio;
          const pointLng = lng1 + (lng2 - lng1) * ratio;

          points.push({
            latitude: pointLat,
            longitude: pointLng,
            distance: nextPointDistance,
            pointNumber: pointCounter++
          });

          nextPointDistance += intervalMiles;
        }

        currentDistance += segmentDistance;
      }
    });

    // Always add the ending point if it's not too close to the last generated point
    if (segments.length > 0) {
      const lastSegment = segments[segments.length - 1];
      if (lastSegment.length > 0) {
        const [endLat, endLng] = lastSegment[lastSegment.length - 1];
        const lastPoint = points[points.length - 1];

        // Only add end point if it's more than half the interval away from the last point
        if (calculateDistance(lastPoint.latitude, lastPoint.longitude, endLat, endLng) > intervalMiles / 2) {
          points.push({
            latitude: endLat,
            longitude: endLng,
            distance: currentDistance,
            pointNumber: pointCounter++
          });
        }
      }
    }

    return points;
  };

  useEffect(() => {
    fetchRoutes();
    fetchRoutePoints();
  }, [filterRoute, filterType]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Route Points Management</h2>
          <p className="text-gray-600">Create and manage GPS waypoints for bus routes</p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={() => setShowCreateForm(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center"
          >
            ➕ Add Route Point
          </button>
          <button
            onClick={() => setShowRouteForm(true)}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 flex items-center"
          >
            🛣️ Add Route
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow flex space-x-4">
        <div className="flex-1">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Filter by Route
          </label>
          <select
            value={filterRoute}
            onChange={(e) => setFilterRoute(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2"
          >
            <option value="">All Routes</option>
            <option value="unassigned">Unassigned Points</option>
            {routes.map(route => (
              <option key={route.id} value={route.id}>
                {route.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Filter by Type
          </label>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2"
          >
            <option value="">All Types</option>
            <option value="waypoint">Waypoint</option>
            <option value="stop">Stop</option>
            <option value="terminal">Terminal</option>
            <option value="landmark">Landmark</option>
          </select>
        </div>
        <div className="flex items-end space-x-2">
          <button
            onClick={() => {
              setFilterRoute('');
              setFilterType('');
            }}
            className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600"
          >
            Clear Filters
          </button>
          <button
            onClick={() => setFilterRoute('unassigned')}
            className="bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600"
          >
            Show Unassigned
          </button>
        </div>
      </div>

      {/* Bulk Assignment Section */}
      {selectedPoints.size > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-medium text-blue-900">
                {selectedPoints.size} route point{selectedPoints.size !== 1 ? 's' : ''} selected
              </h3>
              <p className="text-sm text-blue-700 mt-1">
                Assign selected points to a route
              </p>
            </div>
            <button
              onClick={() => setSelectedPoints(new Set())}
              className="text-blue-600 hover:text-blue-800 text-sm font-medium"
            >
              Clear Selection
            </button>
          </div>

          {showBulkAssignForm ? (
            <div className="mt-4 flex items-end space-x-3">
              <div className="flex-1">
                <label className="block text-sm font-medium text-blue-900 mb-1">
                  Select Route
                </label>
                <select
                  value={bulkAssignRouteId}
                  onChange={(e) => setBulkAssignRouteId(e.target.value)}
                  className="w-full border border-blue-300 rounded-lg px-3 py-2 bg-white"
                >
                  <option value="">Select a route...</option>
                  {routes.map(route => (
                    <option key={route.id} value={route.id}>
                      {route.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                onClick={handleBulkAssignToRoute}
                disabled={!bulkAssignRouteId || loading}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:bg-gray-300"
              >
                Assign to Route
              </button>
              <button
                onClick={() => {
                  setShowBulkAssignForm(false);
                  setBulkAssignRouteId('');
                }}
                className="bg-gray-300 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-400"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="mt-3">
              <button
                onClick={() => setShowBulkAssignForm(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
              >
                📌 Assign Selected to Route
              </button>
            </div>
          )}
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-600">❌ {error}</p>
        </div>
      )}

      {/* Route Points List */}
      {loading ? (
        <div className="text-center py-8">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <p className="mt-2 text-gray-600">Loading route points...</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">
              Route Points ({routePoints.length})
            </h3>
          </div>

          {routePoints.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">No route points found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      <input
                        type="checkbox"
                        checked={routePoints.length > 0 && selectedPoints.size === routePoints.length}
                        onChange={handleSelectAll}
                        className="rounded border-gray-300 cursor-pointer"
                        title="Select all visible route points"
                      />
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Coordinates
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Sequence
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {routePoints.map((point) => (
                    <tr key={point.id} className={selectedPoints.has(point.id) ? 'bg-blue-50' : ''}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <input
                          type="checkbox"
                          checked={selectedPoints.has(point.id)}
                          onChange={() => handleTogglePointSelection(point.id)}
                          className="rounded border-gray-300 cursor-pointer"
                        />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {point.name}
                          </div>
                          {point.description && (
                            <div className="text-sm text-gray-500">
                              {point.description}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        <div>
                          📍 {point.latitude.toFixed(6)}, {point.longitude.toFixed(6)}
                        </div>
                        {point.route_id && (
                          <div className="text-xs text-gray-500">
                            Route: {routes.find(r => r.id === point.route_id)?.name || point.route_id}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${point.point_type === 'stop' ? 'bg-blue-100 text-blue-800' :
                          point.point_type === 'terminal' ? 'bg-purple-100 text-purple-800' :
                            point.point_type === 'landmark' ? 'bg-green-100 text-green-800' :
                              'bg-gray-100 text-gray-800'
                          }`}>
                          {point.point_type}
                          {point.is_stop && ' 🚏'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        #{point.sequence_number}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${point.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                          {point.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                        <button
                          onClick={() => handleEdit(point)}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          ✏️ Edit
                        </button>
                        <button
                          onClick={() => handleToggleActive(point.id)}
                          className={`${point.is_active ? 'text-red-600 hover:text-red-900' : 'text-green-600 hover:text-green-900'
                            }`}
                        >
                          {point.is_active ? '⏸️ Disable' : '▶️ Enable'}
                        </button>
                        <button
                          onClick={() => handleDelete(point.id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          🗑️ Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Create/Edit Form Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">
                {editingPoint ? 'Edit Route Point' : 'Create New Route Point'}
              </h3>
              <button
                onClick={handleCloseForm}
                className="text-gray-400 hover:text-gray-600"
              >
                ✖️
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  placeholder="e.g., Mile 31 Western Highway"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  rows="2"
                  placeholder="Optional description..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Latitude *
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={formData.latitude}
                    onChange={(e) => setFormData(prev => ({ ...prev, latitude: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    placeholder="17.123456"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Longitude *
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={formData.longitude}
                    onChange={(e) => setFormData(prev => ({ ...prev, longitude: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    placeholder="-88.123456"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleGetCurrentLocation}
                className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700"
              >
                📍 Use Current Location
              </button>

              {/* Interactive Map */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Click on Map to Set Location
                </label>
                <div className="h-64 rounded-lg overflow-hidden border border-gray-300">
                  <MapContainer
                    center={[17.5059, -88.1966]}
                    zoom={10}
                    style={{ height: '100%', width: '100%' }}
                  >
                    <TileLayer
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    />
                    <MapClickHandler onLocationSelect={handleMapLocationSelect} />

                    {/* Show marker if coordinates are set */}
                    {formData.latitude && formData.longitude && (
                      <Marker
                        position={[parseFloat(formData.latitude), parseFloat(formData.longitude)]}
                        icon={L.icon({
                          iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png',
                          shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
                          iconSize: [25, 41],
                          iconAnchor: [12, 41],
                          popupAnchor: [1, -34],
                          shadowSize: [41, 41]
                        })}
                      />
                    )}
                  </MapContainer>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Click anywhere on the map to set coordinates automatically
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Assign to Route
                  </label>
                  <select
                    value={formData.route_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, route_id: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  >
                    <option value="">Select a route (optional)</option>
                    {routes.map(route => (
                      <option key={route.id} value={route.id}>
                        {route.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Sequence Number
                  </label>
                  <input
                    type="number"
                    value={formData.sequence_number}
                    onChange={(e) => setFormData(prev => ({ ...prev, sequence_number: parseInt(e.target.value) || 0 }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    min="0"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Point Type
                </label>
                <select
                  value={formData.point_type}
                  onChange={(e) => setFormData(prev => ({ ...prev, point_type: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                >
                  <option value="waypoint">Waypoint</option>
                  <option value="stop">Stop</option>
                  <option value="terminal">Terminal</option>
                  <option value="landmark">Landmark</option>
                </select>
              </div>

              <div className="flex items-center space-x-4">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.is_stop}
                    onChange={(e) => setFormData(prev => ({ ...prev, is_stop: e.target.checked }))}
                    className="mr-2"
                  />
                  Is Stop (buses stop here)
                </label>

                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
                    className="mr-2"
                  />
                  Active
                </label>
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700"
                >
                  {editingPoint ? 'Update Point' : 'Create Point'}
                </button>
                <button
                  type="button"
                  onClick={handleCloseForm}
                  className="flex-1 bg-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-400"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Route Form Modal */}
      {showRouteForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-4xl w-full max-h-[95vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">
                🛣️ Create Route with Multiple Points
              </h3>
              <button
                onClick={handleCloseRouteForm}
                className="text-gray-400 hover:text-gray-600"
              >
                ✖️
              </button>
            </div>

            <form onSubmit={handleRouteSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Route Name Prefix *
                  </label>
                  <input
                    type="text"
                    required
                    value={routeFormData.name}
                    onChange={(e) => setRouteFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    placeholder="e.g., West, Highway 1"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Points will be named: "{routeFormData.name} Point 1", "{routeFormData.name} Point 2", etc.
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Distance Interval (miles) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    required
                    value={routeFormData.interval_miles}
                    onChange={(e) => {
                      const newInterval = parseFloat(e.target.value);
                      setRouteFormData(prev => ({ ...prev, interval_miles: newInterval }));
                      // Regenerate preview if route exists
                      if (drawnLine && drawnLine.length > 0 && newInterval > 0) {
                        const preview = generateRoutePoints(drawnLine, newInterval);
                        setPreviewPoints(preview);
                      }
                    }}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    placeholder="1.0"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={routeFormData.description}
                  onChange={(e) => setRouteFormData(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  rows="2"
                  placeholder="Optional description for this route..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Assign to Route
                </label>
                <select
                  value={routeFormData.route_id}
                  onChange={(e) => {
                    // console.log('Selected route ID:', e.target.value); // DEBUG
                    const selectedRoute = routes.find(r => r.id === e.target.value);
                    // console.log('Selected route object:', selectedRoute); // DEBUG
                    setRouteFormData(prev => ({ ...prev, route_id: e.target.value }));
                  }}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                >
                  <option value="">Select a route (optional)</option>
                  {routes.map(route => (
                    <option key={route.id} value={route.id}>
                      {route.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Map Drawing Section - We'll add this in the next step */}
              <div className="border-t pt-4">
                <h4 className="text-md font-medium text-gray-900 mb-3">
                  📍 Draw Route on Map
                </h4>
                <RouteDrawingMap
                  onLineComplete={(segments) => {
                    setDrawnLine(segments);
                    // Generate preview points when route is completed
                    if (segments && segments.length > 0 && routeFormData.interval_miles > 0) {
                      const preview = generateRoutePoints(segments, routeFormData.interval_miles);
                      setPreviewPoints(preview);
                    }
                  }}
                  drawnLine={drawnLine}
                  onClearLine={() => {
                    setDrawnLine(null);
                    setPreviewPoints([]);
                  }}
                  previewPoints={previewPoints}
                  intervalMiles={routeFormData.interval_miles}
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="submit"
                  disabled={!drawnLine || loading}
                  className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 disabled:bg-gray-300"
                >
                  {loading ? 'Creating Points...' : 'Create Route Points'}
                </button>
                <button
                  type="button"
                  onClick={handleCloseRouteForm}
                  className="flex-1 bg-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-400"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoutePointsView;