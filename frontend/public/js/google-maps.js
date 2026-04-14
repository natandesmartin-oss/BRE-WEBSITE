/**
 * Google Maps - Zone d'intervention BRA
 * Affiche Auriol avec un cercle de 190km (inclut Valence et Monaco)
 */

let map;
let marker;
let circle;

// Coordonnées d'Auriol (ajustées pour centrer Valence et Monaco)
const AURIOL_COORDS = {
  lat: 43.365878,
  lng: 5.615770
};

const RADIUS_KM = 190;
const RADIUS_METERS = RADIUS_KM * 1000;

/**
 * Initialise la carte Google Maps
 * Fonction appelée automatiquement par l'API Google Maps
 */
function initMap() {
  console.log('🗺️ Initialisation Google Maps...');

  // Vérifier que l'élément existe
  const mapElement = document.getElementById('google-map');

  if (!mapElement) {
    console.error('❌ Élément google-map non trouvé');
    return;
  }

  // Vérifier que Google Maps est chargé
  if (typeof google === 'undefined' || typeof google.maps === 'undefined') {
    console.error('❌ Google Maps API non chargée');
    showErrorMessage(mapElement, 'API Google Maps non chargée. Vérifiez votre clé API.');
    return;
  }

  console.log('✓ Google Maps API détectée');

  try {
    // Créer la carte centrée sur Auriol
    map = new google.maps.Map(mapElement, {
      center: AURIOL_COORDS,
      zoom: 8,
      mapTypeControl: true,
      streetViewControl: false,
      fullscreenControl: true,
      styles: [
        {
          "featureType": "poi",
          "elementType": "labels",
          "stylers": [{ "visibility": "off" }]
        }
      ]
    });

    // Ajouter un marqueur sur Auriol
    marker = new google.maps.Marker({
      position: AURIOL_COORDS,
      map: map,
      title: 'BRA - Auriol',
      icon: {
        path: google.maps.SymbolPath.CIRCLE,
        scale: 10,
        fillColor: '#0e176a',
        fillOpacity: 1,
        strokeColor: '#b49f40',
        strokeWeight: 3
      },
      animation: google.maps.Animation.DROP
    });

    // Ajouter une info window au clic sur le marqueur
    const infoWindow = new google.maps.InfoWindow({
      content: `
        <div style="padding: 10px; font-family: Inter, sans-serif;">
          <h3 style="margin: 0 0 8px 0; color: #0e176a; font-size: 16px;">
            BRA - Bâtiment Rénovation Aménagement
          </h3>
          <p style="margin: 0; color: #666; font-size: 14px;">
            📍 712 Chemin du Pont de Saint Claude<br>
            13390 Auriol
          </p>
          <p style="margin: 8px 0 0 0; color: #666; font-size: 14px;">
            📞 <a href="tel:+33669097159" style="color: #0e176a;">06 69 09 71 59</a>
          </p>
        </div>
      `
    });

    marker.addListener('click', () => {
      infoWindow.open(map, marker);
    });

    // Ajouter un cercle de 190km autour d'Auriol
    circle = new google.maps.Circle({
      map: map,
      center: AURIOL_COORDS,
      radius: RADIUS_METERS,
      fillColor: '#b49f40',
      fillOpacity: 0.15,
      strokeColor: '#b49f40',
      strokeOpacity: 0.6,
      strokeWeight: 2
    });

    // Ajuster le zoom pour afficher tout le cercle
    const bounds = circle.getBounds();
    map.fitBounds(bounds);

    // Ajouter une légende
    const legendDiv = document.createElement('div');
    legendDiv.style.backgroundColor = 'white';
    legendDiv.style.padding = '12px';
    legendDiv.style.margin = '10px';
    legendDiv.style.borderRadius = '8px';
    legendDiv.style.boxShadow = '0 2px 8px rgba(0,0,0,0.15)';
    legendDiv.style.fontFamily = 'Inter, sans-serif';
    legendDiv.style.fontSize = '14px';
    legendDiv.innerHTML = `
      <div style="display: flex; align-items: center; gap: 8px;">
        <div style="width: 20px; height: 20px; background: rgba(180, 159, 64, 0.3); border: 2px solid #b49f40; border-radius: 50%;"></div>
        <span style="color: #333; font-weight: 500;">Zone d'intervention : ${RADIUS_KM} km</span>
      </div>
    `;
    map.controls[google.maps.ControlPosition.TOP_LEFT].push(legendDiv);

    console.log('✓ Google Maps initialisé avec succès');

  } catch (error) {
    console.error('❌ Erreur initialisation Google Maps:', error);
    console.error('❌ Stack:', error.stack);
    showErrorMessage(mapElement,
      `Erreur technique: ${error.message}\n\n` +
      'Vérifiez la console du navigateur pour plus de détails.'
    );
  }
}

/**
 * Affiche un message d'erreur dans l'élément map
 */
function showErrorMessage(mapElement, message) {
  console.error('❌ Erreur Google Maps:', message);
  mapElement.innerHTML = `
    <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; background: #fff3cd; border: 2px solid #ffc107; border-radius: 12px; color: #856404; padding: 30px; text-align: center;">
      <div style="font-size: 3rem; margin-bottom: 1rem;">⚠️</div>
      <p style="margin-bottom: 10px; font-weight: 700; font-size: 18px; color: #856404;">Erreur de chargement de la carte</p>
      <p style="font-size: 14px; margin-bottom: 15px; color: #856404;">${message}</p>
      <div style="background: white; padding: 15px; border-radius: 8px; margin-top: 15px; border-left: 4px solid #0e176a;">
        <p style="font-weight: 600; color: #0e176a; margin-bottom: 5px;">BRA - Zone d'intervention</p>
        <p style="font-size: 14px; color: #666;">📍 Auriol et jusqu'à 190 km alentours (Valence, Monaco inclus)</p>
      </div>
      <a href="https://www.google.com/maps/place/Auriol,+France" target="_blank" rel="noopener" style="margin-top: 15px; padding: 10px 20px; background: #0e176a; color: white; text-decoration: none; border-radius: 8px; font-weight: 600; transition: background 0.3s;" onmouseover="this.style.background='#b49f40'" onmouseout="this.style.background='#0e176a'">
        📍 Voir sur Google Maps
      </a>
      <details style="margin-top: 20px; text-align: left; width: 100%; max-width: 500px;">
        <summary style="cursor: pointer; font-weight: 600; color: #856404;">Détails techniques</summary>
        <pre style="background: #f5f5f5; padding: 10px; border-radius: 4px; overflow-x: auto; font-size: 12px; margin-top: 10px; text-align: left;">${message}</pre>
      </details>
    </div>
  `;
}

/**
 * Gestion des erreurs Google Maps
 */
window.gm_authFailure = function() {
  console.error('❌ Google Maps: Erreur d\'authentification - Clé API invalide ou restrictions incorrectes');
  const mapElement = document.getElementById('google-map');
  if (mapElement) {
    showErrorMessage(mapElement,
      'Clé API invalide ou restrictions incorrectes.\n' +
      'Vérifiez que :\n' +
      '1. La clé API est correcte\n' +
      '2. "Maps JavaScript API" est activée\n' +
      '3. Les restrictions de clé sont correctes'
    );
  }
};

// Fallback si Google Maps ne charge pas
window.addEventListener('load', () => {
  setTimeout(() => {
    if (!map && document.getElementById('google-map')) {
      console.warn('⚠️ Google Maps non chargé après 5s');
      const mapElement = document.getElementById('google-map');
      if (mapElement && !mapElement.querySelector('div')) {
        showErrorMessage(mapElement,
          'La carte Google Maps n\'a pas pu se charger.\n' +
          'Vérifiez :\n' +
          '1. Votre connexion internet\n' +
          '2. La clé API Google Maps\n' +
          '3. La console pour plus de détails'
        );
      }
    }
  }, 5000);
});

// Export pour usage global
window.initMap = initMap;
