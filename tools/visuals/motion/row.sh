# node strip of a clip: row.sh out clip f0,f1,.. yaw kind
F=$(python3 -c "print(','.join('$2:%s'%x for x in '$3'.split(',')))"); W=${W:-230} H=${H:-330} FV=${FV:-21} CY=${CY:-1.0} node fb.cjs $1 $F ${5:-rifle} "$4" && python3 - $1 ${W:-230} ${H:-330} ${COLS:-10} <<'P'
from PIL import Image
import sys
o,W,H,C=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]);im=Image.open(o);n=im.size[1]//H;g=Image.new('RGB',(W*min(C,n),H*-(-n//C)))
for i in range(n):g.paste(im.crop((0,H*i,W,H*i+H)),(W*(i%C),H*(i//C)))
g.save(o,quality=88)
P
