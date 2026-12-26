export const environment = {
    production: false,
    // Los temas de la web (roadmap ACTIVO_temas-web): encendidos en producción desde el 2026-11-26 (propietario: «publícalos»).
    // Apagados, A en oscuro (la web de siempre), sin bienvenida ni selector.
    temasWeb: true,
    firestoreDatabaseId: 'fichas-rol',
    firebase: {
        projectId: 'yosiftware-fichas',
        appId: '1:89131912577:web:e44115b5692471f58eec80',
        databaseURL: 'https://yosiftware-fichas-default-rtdb.europe-west1.firebasedatabase.app',
        storageBucket: 'yosiftware-fichas.appspot.com',
        locationId: 'europe-west',
        apiKey: 'AIzaSyA8EKaHtmn2K7dXYcd23XBT2hc-vKx26gs',
        authDomain: 'yosiftware-fichas.firebaseapp.com',
        messagingSenderId: '89131912577',
    },

    apiUrl: 'https://fichas-api.yosiftware.es/',

    // Quién puede enmarcar el creador de personajes (docs/publica/CREADOR_INCRUSTADO.md). La misma lista va en el
    // `frame-ancestors` de esa ruta: scripts/csp-incrustada.mjs la saca de aquí y comprueba firebase.json al compilar.
    creadorIncrustado: {
        origenes: ['https://cronica.yosiftware.es'],
    },

    // Plataforma Yosiftware (ecosistema-kit/ACCESO.md): la cuenta, la sesión y lo social son suyos.
    plataforma: {
        entorno: 'produccion',
        sdkUrl: 'https://cuentas.yosiftware.es/sdk/v1/yosiftware.js',
        apiUrl: 'https://cuentas-api.yosiftware.es',
        socialUrl: 'https://social.yosiftware.es',
    },
}
