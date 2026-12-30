import {createRequire} from 'node:module';
import {buildAudioWindow,verifyAudioWindow} from './donors/autodisco/scripts/audio-window.mjs';
import {prepareAudioLookTwice,verifyAudioPair} from './donors/autodisco/scripts/audio-look-twice.mjs';
const require=createRequire(import.meta.url);
const {inspectAudio}=require('./donors/toaster/render/analyze.cjs');
const {deriveFullSongForm}=require('./donors/toaster/nextgen/full-song-form.cjs');
const {deriveListeningField}=require('./donors/toaster/nextgen/listening-field.cjs');
const {buildListeningEye}=require('./donors/toaster/generation/listening-eye.cjs');
const [file,mode,...args]=process.argv.slice(2);
if(mode==='window'){
 const w=await buildAudioWindow({schema:'autodisco.audio-window-request/v0',source_path:file,start_ms:Number(args[0]),end_ms:Number(args[1]),declared_metadata:{window_label:'Selected local evidence'}});
 verifyAudioWindow(w);
 const pair=prepareAudioLookTwice({schema:'autodisco.audio-look-twice-prepare-request/v0',window:w});
 verifyAudioPair(pair,w);
 // Do not send or retain audio bytes: these are two prepared independent inquiries, not completed model judgments.
 console.log(JSON.stringify({source:w.source.sha256,window:w.canonical_audio.sha256,bounds:w.requested_bounds,pair_id:pair.pair_id,packets:pair.packets,status:'PREPARED_NOT_HEARD_BY_MODELS'}));
}else{
 const a=await inspectAudio(file);
 const form=deriveFullSongForm({durationSeconds:a.duration,sections:a.sections});
 const field=deriveListeningField({fullSongForm:form,songRef:{durationSeconds:a.duration,sourceSha256:a.sourceSha256}});
 const eye=buildListeningEye({analysis:{durationSeconds:a.duration,sections:a.sections.map(s=>({startSeconds:s.start,endSeconds:s.end,energy:s.energy,label:s.label}))},rootSeed:a.sourceSha256});
 console.log(JSON.stringify({sha256:a.sourceSha256,duration:a.duration,energySamples:a.energySamples,sections:a.sections,form,field,eye}));
}
