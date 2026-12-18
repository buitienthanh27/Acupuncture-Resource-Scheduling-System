import {setImmediate} from 'node:timers/promises'
import {strToU8,zip,type Zippable} from 'fflate'
import type {AggregateTable,DailySnapshot,KpiWriterPort,XlsxWriterPort} from '../../application/ports/reporting.js'
import type {DailyRow} from '../../domain/reporting/daily.js'

const columns=['reportDate','patientCode','patientName','employeeCode','employeeName','methodCode','methodName',
  'diagnosisCode','diagnosisName','actualStartedAt','actualEndedAt','rolesPerformed','actualDirectMinutes',
  'sessionId','procedureExecutionId','executionStatus','isBackfill'] as const satisfies readonly (keyof DailyRow)[]
const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const bookType='application/vnd.openxmlformats-officedocument.spreadsheetml.'
const timezone='Asia/Ho_Chi_Minh'
const local=new Intl.DateTimeFormat('sv-SE',{timeZone:timezone,dateStyle:'short',timeStyle:'medium',hourCycle:'h23'})
function serial(time:number){
  // Excel stores local wall time as days since 1899-12-30, without an offset.
  const stamp=local.format(time).replace(' ','T')+'Z'
  return (Date.parse(stamp)+time%1000)/86400000+25569
}
function text(value:string){
  return value.replace(/_x[\da-f]{4}_/gi,s=>'_x005F_'+s.slice(1)).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/gu,'')
    .replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
}
function row(i:number,values:readonly (string|number|boolean|null)[],daily=false){
  return '<row r="'+i+'"'+(i===1?' ht="23" customHeight="1"':'')+'>'+values.map((v,j)=>{
    const cell='<c r="'+String.fromCharCode(65+j)+i+'"'
    if(v===null)return cell+'/>'
    if(typeof v==='boolean')return cell+' t="b"><v>'+Number(v)+'</v></c>'
    if(typeof v==='number'){
      const date=daily&&(j===9||j===10)
      return cell+' s="'+(date?2:daily?3:0)+'"><v>'+(date?serial(v):v)+'</v></c>'
    }
    // An inline string has no formula or hyperlink relationship, even for "=..." input.
    return cell+' s="'+(i===1?1:0)+'" t="inlineStr"><is><t xml:space="preserve">'+text(v)+'</t></is></c>'
  }).join('')+'</row>'
}
function sheet(widths:number[]){
  return '<worksheet xmlns="'+ns+'"><sheetViews><sheetView workbookViewId="0">'+
    '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'+
    '<cols>'+widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols><sheetData>'
}
const styles=`<styleSheet xmlns="${ns}">
<numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy-mm-dd hh:mm:ss"/></numFmts>
<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FF104D48"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="4"><xf xfId="0"/><xf xfId="0" fontId="1" fillId="2" applyFont="1" applyFill="1"/>
<xf xfId="0" numFmtId="164" applyNumberFormat="1"/><xf xfId="0" numFmtId="2" applyNumberFormat="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`
function relationships(entries:string[][]){
  return '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+
    entries.map(([type,target],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/'+type+'" Target="'+target+'"/>').join('')+'</Relationships>'
}
function archive(files:Zippable,signal:AbortSignal){
  return new Promise<Uint8Array>((resolve,reject)=>{
    signal.throwIfAborted()
    const stop=zip(files,{level:3},(error,data)=>{
      signal.removeEventListener('abort',abort)
      if(error)reject(error)
      else resolve(data)
    })
    function abort(){stop();reject(signal.reason)}
    signal.addEventListener('abort',abort,{once:true})
  })
}
export class DailyWorkbook implements XlsxWriterPort {
  async write(data:DailySnapshot,signal:AbortSignal){
    signal.throwIfAborted()
    const lines=[sheet([16,18,28,20,28,18,30,19,28,24,24,36,24,40,40,21,15]),row(1,columns)]
    for(const [i,item] of data.rows.entries()){
      if(i%250===0)await setImmediate(undefined,{signal})
      lines.push(row(i+2,columns.map(c=>item[c]),true))
    }
    lines.push('</sheetData><autoFilter ref="A1:Q'+(data.rows.length+1)+'"/></worksheet>')
    const meta=[
      ['Field','Value'],['reportDate',data.filter.date],['timezone',timezone],
      ['generatedAt',local.format(data.generatedAt)],['revision',data.revision],['rowCount',data.rows.length],
      ['distinctExecutions',data.distinctExecutions],['employeeId',data.filter.employeeId??'ALL'],
      ['procedureId',data.filter.procedureId??'ALL'],
      ['actualStartedAt / actualEndedAt','Khoảng từ lúc bắt đầu đến lúc kết thúc tham gia, có thể gián đoạn. Ngày báo cáo theo kết thúc thủ thuật.'],
      ['actualDirectMinutes','Tổng phút trực tiếp, loại thời gian tạm dừng, giám sát và vệ sinh.'],
      ['isBackfill','Lịch sử dùng giờ của thủ thuật. Để trống số phút trực tiếp khi thiếu giờ riêng từng người.'],
    ]
    return workbook('Executions',lines,meta,signal)
  }
}

export class KpiWorkbook implements KpiWriterPort {
  async write(table:AggregateTable,signal:AbortSignal){
    signal.throwIfAborted()
    const lines=[sheet([22,45,24,16]),row(1,['Nguồn','Chỉ số','Giá trị','Đơn vị'])]
    for(const [i,item] of table.rows.entries())lines.push(row(i+2,item))
    lines.push('</sheetData><autoFilter ref="A1:D'+(table.rows.length+1)+'"/></worksheet>')
    return workbook('KPI',lines,[
      ['Phạm vi','Thời gian tại phòng khám'],['Múi giờ',timezone],['Từ',local.format(table.from)],
      ['Đến (không bao gồm)',local.format(table.to)],['Tạo lúc',local.format(table.generatedAt)],
      ['Phiên bản dữ liệu',table.revision],['Mã nhóm','Gói và thủ thuật dùng số thay thế chỉ trong tệp này.'],
      ['Chưa đủ dữ liệu','Không có căn cứ tính hoặc mẫu số bằng 0. Giá trị này khác với số 0 đã đo được.'],
    ],signal)
  }
}

function workbook(name:'KPI'|'Executions',lines:string[],meta:(string|number)[][],signal:AbortSignal){
  const overrides=[['workbook.xml','sheet.main'],['styles.xml','styles'],['worksheets/sheet1.xml','worksheet'],['worksheets/sheet2.xml','worksheet']]
  return archive({
    '[Content_Types].xml':strToU8('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'+
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'+
      '<Default Extension="xml" ContentType="application/xml"/>'+overrides.map(([path,type])=>
        '<Override PartName="/xl/'+path+'" ContentType="'+bookType+type+'+xml"/>').join('')+'</Types>'),
    '_rels/.rels':strToU8(relationships([['officeDocument','xl/workbook.xml']])),
    'xl/workbook.xml':strToU8('<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets>'+
      '<sheet name="'+name+'" sheetId="1" r:id="rId1"/><sheet name="Metadata" sheetId="2" r:id="rId2"/></sheets></workbook>'),
    'xl/_rels/workbook.xml.rels':strToU8(relationships([['worksheet','worksheets/sheet1.xml'],['worksheet','worksheets/sheet2.xml'],['styles','styles.xml']])),
    'xl/styles.xml':strToU8(styles),'xl/worksheets/sheet1.xml':strToU8(lines.join('')),
    'xl/worksheets/sheet2.xml':strToU8(sheet([36,116])+meta.map((values,i)=>row(i+1,values)).join('')+'</sheetData></worksheet>'),
  },signal)
}
