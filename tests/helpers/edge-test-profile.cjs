'use strict';
// Edge de test : profil temporaire de Playwright, hors dossier synchronisé, sans compte ni synchronisation.
const os=require('os');
const ARGS=['--no-first-run','--disable-sync','--disable-background-networking','--disable-extensions','--disable-features=msImplicitSignin,msEdgeSigninPromo,msSyncOnboarding,msPasswordManagerPromo'];
exports.playwrightLaunchOptions=()=>{if(/[\\/](onedrive[^\\/]*|dropbox|google drive)([\\/]|$)/i.test(os.tmpdir()))throw Error('Profil de test refusé : dossier synchronisé');return{channel:'msedge',headless:true,args:ARGS}};