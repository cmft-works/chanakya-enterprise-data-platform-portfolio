import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {allocate} from '../dist/allocate.mjs'
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{console.log(JSON.stringify(allocate(JSON.parse(await readFile(process.argv[2],'utf8'))),null,2))}
 catch(err){console.error(err.message);process.exitCode=1}
}
