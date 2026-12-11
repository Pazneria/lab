// Authoring entry point and fallback for browsers without DecompressionStream.
import {machines} from './cabinets.js';
import {architecture} from './room.js';
import {furnishings} from './props.js';
import {compileWorld} from './forge.js';
export function assemble(){
  machines();
  architecture();
  furnishings();
  return compileWorld();
}
