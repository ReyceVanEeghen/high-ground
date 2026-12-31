import json,re
J=json.load(open('/tmp/guns31/t/sol.json'));old=None
p='/home/claude/w_guns/visuals/md-arms.js';s=open(p).read();i=s.index('/*HOLD{*/')+9;j=s.index('/*}HOLD*/')
cur=s[i:j]
import subprocess
if cur!='{}':
    old=json.loads(re.sub(r'(\w+):',r'"\1":',cur).replace(':.',':0.').replace('[.','[0.').replace(',.',',0.').replace('-.','-0.'));old.update(J);J=old
f=lambda a,n:'['+','.join(re.sub(r'^(-?)0\.',r'\1.',('%.*f'%(n,x)).rstrip('0').rstrip('.')) or '0' for x in a)+']'
o='{'+',\n '.join('%s:{m:%s,d:%s,p:%s}'%(k,f(v['m'],4),f(v['d'],4),f([v['p'][0]],4)[:-1]+','+f(v['p'][1:],3)[1:]) for k,v in J.items())+'}'
o=o.replace('[-0,','[0,').replace(',-0,',',0,').replace(',-0]',',0]')
open(p,'w').write(s[:i]+o+s[j:]);print(len(J),'holds',len(o),'bytes')
