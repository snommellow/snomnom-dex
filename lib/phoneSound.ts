/** An iPhone stops the music of its other apps as soon as a page makes a sound, unless the page says beforehand that its own may be heard along with it. Runs before anything can be heard; other browsers don't know it, and mix anyway. */
export const PHONE_SOUND_SCRIPT = `try{if(navigator.audioSession)navigator.audioSession.type="ambient"}catch(e){}`;
