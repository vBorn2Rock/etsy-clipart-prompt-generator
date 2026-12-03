/* Pure prompt-generation and persistence helpers; shared by the app and tests. */
const KEYS = categories.map(category => category[0]);
const emptyConfig = () => Object.fromEntries(KEYS.map(key => [key, []]));
const clean = text => text.trim().replace(/\s+/g, ' ');
const unique = values => [...new Map(values.map(value => [clean(value).toLowerCase(), clean(value)])).values()].filter(Boolean);
const list = values => values.length < 2 ? (values[0] || '') : values.length === 2
    ? values.join(' and ') : values.slice(0, -1).join(', ') + ', and ' + values.at(-1);
const sentence = text => /[.!?]$/.test(text.trim()) ? text.trim() : text.trim() + '.';
const clone = value => JSON.parse(JSON.stringify(value));

// Default quality is visible in the selector; it alone never starts a prompt.
const defaultOutputs = ['Transparent Background', 'Isolated Subject', 'Printable PNG'];
const defaultQuality = ['Clean Edges', 'High Resolution'];
const defaultConfig = () => ({...emptyConfig(), qualityStyle: [...defaultQuality]});
const lower = value => /^[A-Z0-9]+$/.test(value) ? value : value.toLowerCase().replace(/\b(png|svg|cricut|rgb|cmyk)\b/g, x => x === 'cricut' ? 'Cricut' : x.toUpperCase());
const phraseKey = value => clean(value).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function buildPrompt(config, outputs = [], custom = '', variant = 0) {
    const c = Object.fromEntries(KEYS.map(key => [key, unique((config[key] || []).map(v=>canonicalOption(key,v)))]));
    const hasContent = KEYS.some(k => k !== 'qualityStyle' && c[k].length) || outputs.some(v => !defaultOutputs.includes(v)) || custom.trim() || c.qualityStyle.some(v => !defaultQuality.includes(v));
    if (!hasContent) return '';
    const seen = new Set();
    for (const k of KEYS) c[k] = c[k].filter(v => { const key = phraseKey(v); if (seen.has(key)) return false; seen.add(key); return true; });
    const out = unique(outputs).filter(v => !seen.has(phraseKey(v)));
    const subject = list(c.mainDesign.map(lower));
    const opening = ['Create', 'Illustrate', 'Design', 'Produce', 'Render'][variant % 5];
    const style = list(c.artStyle.map(v => lower(v).replace(/\s+style$/, '')));
    const parts = [subject ? `${opening} clipart featuring ${subject}` : `${opening} a clipart illustration`];
    if (style) parts.push(`using ${style}${/illustration|painting|clipart|sketch|art|design/.test(style) ? '' : ' style'}`);
    if (c.cuteDetails.length) parts.push(`with ${list(c.cuteDetails.map(lower))}`);
    const clauses = [];
    if (c.posePlacement.length) clauses.push('Depict the subject as specified: ' + list(c.posePlacement.map(lower)));
    if (c.colorCombination.length) clauses.push('Use a color palette of ' + list(c.colorCombination.map(lower)));
    if (c.layout.length) clauses.push('Composition: ' + list(c.layout.map(lower)));
    if (c.qualityStyle.includes('8K Resolution')) c.qualityStyle = c.qualityStyle.filter(v=>!['4K Resolution','High Resolution'].includes(v));
    else if(c.qualityStyle.includes('4K Resolution')) c.qualityStyle = c.qualityStyle.filter(v=>v!=='High Resolution');
    if (c.qualityStyle.length) clauses.push('Finish with ' + list(c.qualityStyle.map(lower)));
    if (out.length) clauses.push('Output requirements: ' + list(out.map(lower)));
    if (variant && clauses.length > 1) { const shift = Math.floor(variant / 5) % clauses.length; clauses.push(...clauses.splice(0,shift)); }
    const emphasis = ['', 'Keep the visual treatment cohesive.', 'Give the selected details clear visual emphasis.', 'Maintain a balanced visual hierarchy.'];
    const base = [sentence(parts.join(', ')), ...clauses.map(sentence)];
    // Only suppress exact repeated instructions, never discard novel requirements.
    const existing = new Set([...Object.values(c).flat(), ...out, ...base].map(phraseKey));
    const extra = custom.trim().split(/(?<=[.!?])\s+|\n+/).filter(v => v.trim() && !existing.has(phraseKey(v)));
    return [...base, ...unique(extra).map(sentence), emphasis[Math.floor(variant / 5) % 4]].filter(Boolean).join(' ');
}

// Curated compatible families, not arbitrary combinations from unrelated categories.
const inspirationFamilies = [
    [['Dogs','Cats','Teddy Bears','Bunnies','Highland Cows','Foxes'], ['Watercolor Illustration','Pencil Illustration','Gouache','Kawaii'], ['Neck ribbons','Rosy cheeks','Fluffy Fur'], ['Sitting','Looking Up','Sleeping'], ['Cotton Candy Pink','Peach and Cream','Baby Blue'], ['Full Body','Single Subject','Centered Composition']],
    [['Flowers','Plants','Leaves'], ['Watercolor Illustration','Vintage Illustration','Gouache'], ['Sparkles','Pearl accessories',''], [''], ['Sage Green','Vintage Earth Tones','Peach and Cream'], ['Floral Frame','Centered Composition','Decorative Composition']],
    [['Cupcakes','Donuts','Ice Cream','Boba Tea'], ['Kawaii','Cartoon Illustration','Watercolor Illustration'], ['Rosy cheeks','Tiny smile','Sparkles'], [''], ['Strawberry Pink','Pastel Rainbow','Cotton Candy Pink'], ['Sticker Layout','Single Subject','Centered Composition']],
    [['Christmas','Halloween','Easter','Valentine’s Day Designs'], ['Vintage Illustration','Whimsical Illustration','Watercolor Illustration'], ['Bows','Stars','Sparkles'], [''], ['Warm Neutrals','Vintage Earth Tones','Pastel Rainbow'], ['Decorative Composition','Centered Composition','Sticker Layout']]
];
// Enumerate compatible combinations once; sample without replacement until exhausted.
const inspirationPool = (() => {
 const pool = new Map();
 for (const family of inspirationFamilies) {
  const options = family.map((values,i)=>unique(values.filter(Boolean).map(v=>canonicalOption(KEYS[i],v))).filter(v=>promptData[KEYS[i]].includes(v)));
  const walk = (i,c) => { if(i===6){pool.set(inspirationKey(c),c);return;} for(const v of options[i].length?options[i]:['']) walk(i+1,{...c,[KEYS[i]]:v?[v]:[]}); };
  walk(0,defaultConfig());
 }
 return [...pool.values()];
})();
function inspirationKey(c) {return JSON.stringify(KEYS.map(k=>[...(c[k]||[])].sort()));}
function inspireConfig(random = Math.random, used = [], current = null) {
 const blocked = new Set(used); if(current) blocked.add(inspirationKey(current));
 let candidates = inspirationPool.filter(c=>!blocked.has(inspirationKey(c)));
 if(!candidates.length) candidates = inspirationPool.filter(c=>!current||inspirationKey(c)!==inspirationKey(current));
 const different = current ? candidates.filter(c=>c.mainDesign[0]!==current.mainDesign?.[0]) : candidates;
 if(different.length) candidates=different;
 const subjects = [...new Set(candidates.map(c=>c.mainDesign[0]))];
 const subject = subjects[Math.floor(random()*subjects.length)];
 candidates = candidates.filter(c=>c.mainDesign[0]===subject);
 return clone(candidates[Math.min(candidates.length-1,Math.floor(random()*candidates.length))]);
}
function negativeFor(config, prompt = '') {
    if (!prompt.trim() || config.optimizationMode === 'off') return '';
    if (config.negativeManual != null) return config.negativeManual;
    if (config.optimizationMode === 'manual') return (config.exclusions || []).join(', ');
    return smartExclusions(config.selectedData || {}, config.outputs || [], (config.custom || '') + ' ' + prompt).join(', ');
}
function optimizedText(prompt, config) {
    const exclusions = negativeFor(config, prompt);
    return exclusions ? prompt.trim() + '\n\nAvoid: ' + exclusions.trim().replace(/[.!?]+$/, '') + '.' : prompt;
}

// Each variant has a distinct art direction, not merely a changed opening verb.
const variationDirections = [
 ['Lighting','Use soft, even illumination to reveal the subject without harsh contrast.'],
 ['Lighting','Use gentle directional light to emphasize the subject’s form.'],
 ['Lighting','Use a delicate luminous treatment with subtle tonal transitions.'],
 ['Color','Give the chosen palette a dominant color and smaller accent areas.'],
 ['Color','Distribute the chosen colors in alternating, visually balanced areas.'],
 ['Color','Use the chosen palette with a clear light-to-dark tonal hierarchy.'],
 ['Detail','Concentrate the finest detail at the main focal point.'],
 ['Detail','Distribute small decorative details rhythmically across the design.'],
 ['Detail','Emphasize the defining contours and recognizable features of the subject.'],
 ['Texture','Use subtle surface texture consistent with the selected artistic medium.'],
 ['Texture','Emphasize smooth tonal transitions while preserving the selected medium.'],
 ['Texture','Use restrained tactile accents on the subject’s key features.'],
 ['Composition','Use generous breathing room around the existing composition.'],
 ['Composition','Establish a clear focal point through relative visual weight.'],
 ['Composition','Use a rhythmic arrangement of the existing decorative elements.'],
 ['Composition','Use a compact visual grouping within the requested layout.'],
 ['Finish','Emphasize delicate tonal separation between adjacent forms.'],
 ['Finish','Use crisp focal details and softer secondary details.'],
 ['Finish','Emphasize a readable silhouette with carefully separated interior details.'],
 ['Finish','Use subtle highlights to distinguish important surface details.']
];
function shuffled(values, random) {
 const copy=values.slice(); for(let i=copy.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];} return copy;
}
function makeBatch(config, outputs, custom, count, base = null, random = Math.random) {
 const size = Math.max(0, Math.min(20, Number.isFinite(count) ? Math.floor(count) : 0));
 const prompt = base === null ? buildPrompt(config,outputs,custom) : base.trim();
 if(!prompt) return [];
 const automatic = buildPrompt(config,outputs,custom);
 const c = Object.fromEntries(KEYS.map(k=>[k,config[k]||[]]));
 // Only propose missing attributes for recognized subjects. Never overwrite explicit selections
 // or infer missing attributes from manually edited / custom free-text instructions.
 const compatible = c.mainDesign.length===1 && !custom.trim() && prompt===automatic ? inspirationPool.filter(v=>v.mainDesign[0]===canonicalOption('mainDesign',c.mainDesign[0])) : [];
 const unlocked = ['cuteDetails','posePlacement','layout'].filter(k=>!c[k].length);
 const proposals = new Map();
 for(const v of compatible){
  const extra = unlocked.flatMap(k=>v[k].map(value=>[k,value]));
  if(extra.length) proposals.set(JSON.stringify(extra),extra);
 }
 const choices = shuffled([...proposals.values()],random);
 const directions = shuffled(variationDirections,random);
 return directions.slice(0,size).map(([axis,direction],i)=>{
  const extra = choices.length ? choices[i%choices.length] : [];
  const concrete = extra.map(([k,v])=>({cuteDetails:'Decorative detail: ',posePlacement:'Pose: ',layout:'Layout: '}[k])+lower(v)+'.').join(' ');
  return sentence(prompt)+' '+(concrete?concrete+' ':'')+direction+' Preserve all explicit original requirements.';
 });
}
function smartExclusions(config = {}, outputs = [], custom = '') {
    const values = [...Object.values(config || {}).flat(), ...(outputs || []), custom || ''].map(value => String(value).toLowerCase());
    const subjectText = [...(config.mainDesign || []), custom || ''].join(' ').toLowerCase();
    const hasAny = values.some(Boolean);
    if (!hasAny) return [];
    const result = ['Blurry', 'Low Resolution', 'Watermarks', 'Poor Detailing'];
    if (!/\b(text|lettering|typography|wording|caption|quote|slogan)\b/.test(subjectText)) result.push('Unwanted Text');
    const backgroundSensitive = ['transparent background', 'white background', 'no background', 'isolated subject', 'printable png', 'sticker-ready artwork', 'commercial clipart presentation'].some(flag => values.some(value => value.includes(flag)));
    if (backgroundSensitive) result.push('Unwanted Background Elements');
    if (!values.some(value => /close.up|cropped|seamless pattern|frame/.test(value)) && (backgroundSensitive || values.some(value => /full body|single subject|sticker layout/.test(value)))) result.push('Cropped Subject');
    if (/\b(dogs?|cats?|bunn(?:y|ies)|bears?|cows?|animals?|creatures?|birds?|characters?|girls?|babies|baby|unicorns?|mermaids?|fair(?:y|ies)|dragons?|pandas?|fox(?:es)?)\b/.test(subjectText)) result.push('Extra Limbs', 'Distorted Anatomy');
    if (values.some(value => /single subject|single object/.test(value))) result.push('Duplicate Objects');
    return unique(result);
}

function configurationWarnings(config, outputs) {
    const attributes = [...Object.values(config).flat(), ...outputs].map(value => value.toLowerCase());
    const transparent = attributes.some(value => value.includes('transparent background') || value === 'no background');
    const white = attributes.some(value => value.includes('white background'));
    return transparent && white ? 'Both transparent/no background and white background are selected. Review the conflicting requirements before using this prompt.' : '';
}

let idCounter = 0;
function makeId() {
    return Date.now().toString(36) + '-' + (++idCounter).toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}
function newState() {
    return {
        version: 2, selectedData: defaultConfig(), customOptions: emptyConfig(),
        outputs: [...defaultOutputs], exclusions: [], custom: '', manual: null, negativeManual: null, optimizationMode: 'smart',
        theme: 'dark', favorites: [], history: [], presets: {}
    };
}
function strings(values, max = 2000) {
    if (!Array.isArray(values) || values.length > max || values.some(value => typeof value !== 'string' || value.length > 500)) {
        throw new Error('Invalid option list');
    }
    return unique(values);
}
function configOf(config, partial = false) {
    if (!config || typeof config !== 'object' || Array.isArray(config)) throw new Error('Invalid configuration');
    if (!partial && KEYS.some(key => !Object.hasOwn(config, key))) throw new Error('Missing category');
    if (Object.keys(config).some(key => !KEYS.includes(key))) throw new Error('Unknown category');
    const result=Object.fromEntries(KEYS.map(key => [key, unique(strings(config[key] ?? []).map(v=>canonicalOption(key,v)))]));
 const resolution=['High Resolution','4K Resolution','8K Resolution'];
 const best=resolution.filter(v=>result.qualityStyle.includes(v)).at(-1);
 if(best) result.qualityStyle=result.qualityStyle.filter(v=>!resolution.includes(v)||v===best);
 return result;
}
function textOf(value, nullable = false) {
    if (nullable && value === null) return null;
    if (typeof value !== 'string' || value.length > 100000) throw new Error('Invalid text');
    return value;
}
function knownOptions(values, allowed) {
    const result = strings(values);
    if (result.some(value => !allowed.includes(value))) throw new Error('Unknown output or exclusion option');
    return result;
}
function snapshotOf(source) {
    return {
        selectedData: configOf(source.selectedData),
        outputs: knownOptions(source.outputs ?? [], outputOptions),
        exclusions: knownOptions(source.exclusions ?? [], exclusions),
        custom: textOf(source.custom ?? ''), negativeManual: textOf(source.negativeManual ?? null, true),
        optimizationMode: ['smart','manual','off'].includes(source.optimizationMode) ? source.optimizationMode : 'smart'
    };
}
function validate(raw, legacy = false) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) || (!legacy && raw.version !== 2)) {
        throw new Error('Unsupported backup format');
    }
    const state = newState();
    if (!legacy && Object.keys(state).some(key => key !== 'optimizationMode' && !Object.hasOwn(raw, key))) throw new Error('Incomplete backup');
    state.selectedData = configOf(raw.selectedData, legacy);
    if (raw.theme !== undefined && !['dark', 'light'].includes(raw.theme)) throw new Error('Invalid theme');
    state.theme = raw.theme || 'dark';

    function entries(values) {
        if (!Array.isArray(values) || values.length > 10000) throw new Error('Invalid saved prompts');
        const seenText = new Set(), seenIds = new Set(), result = [];
        for (const entry of values) {
            const old = typeof entry === 'string' && legacy;
            if (!old && (!entry || typeof entry !== 'object' || Array.isArray(entry))) throw new Error('Invalid entry');
            const text = textOf(old ? entry : entry.text);
            if (!text.trim() || seenText.has(text)) continue;
            seenText.add(text);
            const providedId = old ? null : entry.id;
            const id = typeof providedId === 'string' && providedId.length <= 120 && providedId && !seenIds.has(providedId) ? providedId : makeId();
            seenIds.add(id);
            const date = !old && typeof entry.date === 'string' && Number.isFinite(Date.parse(entry.date)) ? entry.date : null;
            result.push({ id, text, date, config: !old && entry.config ? snapshotOf(entry.config) : null });
        }
        return result;
    }
    state.favorites = entries(raw.favorites ?? []);
    state.history = entries(raw.history ?? []).slice(0, 20);
    if (!legacy) {
        state.customOptions = configOf(raw.customOptions);
        state.outputs = knownOptions(raw.outputs, outputOptions);
        state.exclusions = knownOptions(raw.exclusions, exclusions);
        state.custom = textOf(raw.custom);
        state.manual = textOf(raw.manual, true);
        state.negativeManual = textOf(raw.negativeManual, true);
        if (raw.optimizationMode !== undefined && !['smart', 'manual', 'off'].includes(raw.optimizationMode)) throw new Error('Invalid optimization mode');
        state.optimizationMode = raw.optimizationMode || (state.exclusions.length || state.negativeManual !== null ? 'manual' : 'smart');
        if (!raw.presets || typeof raw.presets !== 'object' || Array.isArray(raw.presets) || Object.keys(raw.presets).length > 200) {
            throw new Error('Invalid presets');
        }
        for (const [name, preset] of Object.entries(raw.presets)) {
            if (!name.trim() || name.length > 100 || ['__proto__', 'constructor', 'prototype'].includes(name)) throw new Error('Invalid preset name');
            state.presets[name] = snapshotOf(preset);
        }
    } else {
        // Recover legacy custom options still present in the selected values.
        for (const key of KEYS) {
            state.customOptions[key] = state.selectedData[key].filter(value => !promptData[key].some(option => option.toLowerCase() === value.toLowerCase()));
        }
    }
    return state;
}
