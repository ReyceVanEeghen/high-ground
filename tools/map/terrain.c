// Land for the campaign maps: rain that carves valleys, water that finds its way to the sea, roads that go round the hills.
#include <stdlib.h>
#include <math.h>
#include <string.h>
static unsigned long long S=88172645463325252ULL; static inline float rf(){S^=S<<13;S^=S>>7;S^=S<<17;return (S>>40)/16777216.f;}
static inline float hg(const float*h,int W,int H,float x,float y,float*gx,float*gy){int i=(int)x,j=(int)y;float u=x-i,v=y-j;const float*p=h+j*W+i;float a=p[0],b=p[1],c=p[W],d=p[W+1];*gx=(b-a)*(1-v)+(d-c)*v;*gy=(c-a)*(1-u)+(d-b)*u;return a*(1-u)*(1-v)+b*u*(1-v)+c*(1-u)*v+d*u*v;}
void erode(float*h,const unsigned char*land,int W,int H,int n,int R,float ero,float dep,float cap,float inertia,unsigned long long seed){
 S=seed*2654435761ULL+88172645463325252ULL; int bn=0; int bx[1024],by[1024]; float bw[1024],s=0; for(int j=-R;j<=R;j++)for(int i=-R;i<=R;i++){float d=sqrtf(i*i+j*j);if(d<R){bx[bn]=i;by[bn]=j;bw[bn]=1-d/R;s+=bw[bn];bn++;}} for(int k=0;k<bn;k++)bw[k]/=s;
 for(int q=0;q<n;q++){float x=1+rf()*(W-3),y=1+rf()*(H-3);if(!land[(int)y*W+(int)x])continue;float dx=0,dy=0,v=1,w=1,sd=0;
  for(int l=0;l<90;l++){int ix=(int)x,iy=(int)y,id=iy*W+ix;float u=x-ix,t=y-iy,gx,gy,h0=hg(h,W,H,x,y,&gx,&gy);dx=dx*inertia-gx*(1-inertia);dy=dy*inertia-gy*(1-inertia);float m=sqrtf(dx*dx+dy*dy);if(m<1e-9f)break;dx/=m;dy/=m;x+=dx;y+=dy;if(x<R+1||y<R+1||x>=W-R-2||y>=H-R-2)break;float a,b,h1=hg(h,W,H,x,y,&a,&b),dh=h1-h0;float c=fmaxf(-dh,.0025f)*v*w*cap;
   if(sd>c||dh>0){float d=dh>0?fminf(dh,sd):(sd-c)*dep;sd-=d;h[id]+=d*(1-u)*(1-t);h[id+1]+=d*u*(1-t);h[id+W]+=d*(1-u)*t;h[id+W+1]+=d*u*t;}
   else{float e=fminf((c-sd)*ero,-dh);for(int k=0;k<bn;k++){int p=(iy+by[k])*W+ix+bx[k];h[p]-=e*bw[k];}sd+=e;}
   v=sqrtf(fmaxf(0,v*v-dh*4.f));w*=.985f;if(!land[(int)y*W+(int)x])break;}}}
typedef struct{float k;int i;}N; static N*hp;static int hn; static void psh(float k,int i){int c=hn++;while(c){int p=(c-1)/2;if(hp[p].k<=k)break;hp[c]=hp[p];c=p;}hp[c].k=k;hp[c].i=i;} static N pp(){N r=hp[0],l=hp[--hn];int c=0;for(;;){int a=2*c+1;if(a>=hn)break;if(a+1<hn&&hp[a+1].k<hp[a].k)a++;if(hp[a].k>=l.k)break;hp[c]=hp[a];c=a;}hp[c]=l;return r;}
static const int DX[8]={1,1,0,-1,-1,-1,0,1},DY[8]={0,1,1,1,0,-1,-1,-1};
// priority flood from the sea: every cell gets the neighbour it drains to, then the water is summed downhill
void flow(const float*h,const unsigned char*land,int W,int H,float*fill,int*to,float*acc){int n=W*H;hp=malloc(sizeof(N)*(n+8));hn=0;unsigned char*d=calloc(n,1);int*ord=malloc(sizeof(int)*n);int m=0;
 for(int i=0;i<n;i++){to[i]=-1;fill[i]=h[i];acc[i]=land[i]?1:0;int x=i%W,y=i/W;int e=x==0||y==0||x==W-1||y==H-1;if(!land[i]){d[i]=1;int b=0;for(int k=0;k<8;k++){int a=x+DX[k],c=y+DY[k];if(a>=0&&c>=0&&a<W&&c<H&&land[c*W+a])b=1;}if(b)psh(h[i],i);}else if(e){d[i]=1;psh(h[i]+2.f,i);}}
 while(hn){N q=pp();int i=q.i,x=i%W,y=i/W;ord[m++]=i;for(int k=0;k<8;k++){int a=x+DX[k],c=y+DY[k];if(a<0||c<0||a>=W||c>=H)continue;int j=c*W+a;if(d[j])continue;d[j]=1;to[j]=i;fill[j]=fmaxf(h[j],q.k+1e-5f);psh(fill[j],j);}}
 for(int k=m-1;k>=0;k--){int i=ord[k];if(to[i]>=0)acc[to[i]]+=acc[i];}free(hp);free(d);free(ord);}
// cheapest way for a cart between two places
int road(const float*cost,int W,int H,int a,int b,int*out,int mx){int n=W*H;float*g=malloc(4*n);int*pr=malloc(4*n);for(int i=0;i<n;i++)g[i]=1e18f;hp=malloc(sizeof(N)*(n*8+8));hn=0;g[a]=0;pr[a]=-1;int bx=b%W,by=b/W;psh(0,a);while(hn){N q=pp();int i=q.i;if(i==b)break;int x=i%W,y=i/W;float G=g[i];if(q.k>G+.5f*hypotf(x-bx,y-by)+1e-3f)continue;for(int k=0;k<8;k++){int c=x+DX[k],r=y+DY[k];if(c<0||r<0||c>=W||r>=H)continue;int j=r*W+c;float t=G+(k&1?1.41421f:1.f)*(cost[i]+cost[j])*.5f;if(t<g[j]){g[j]=t;pr[j]=i;psh(t+.5f*hypotf(c-bx,r-by),j);}}}
 int m=0;for(int i=b;i>=0&&m<mx;i=pr[i])out[m++]=i;free(g);free(pr);free(hp);return m;}
// tree crowns: thousands of small round tops, lit from the upper left
void crowns(float*hgt,const float*mask,int W,int H,float step,float r0,unsigned long long seed){S=seed*977+88172645463325252ULL;for(float y=0;y<H;y+=step)for(float x=0;x<W;x+=step){float px=x+(rf()-.5f)*step*1.5f,py=y+(rf()-.5f)*step*1.5f;int ix=(int)px,iy=(int)py;if(ix<3||iy<3||ix>=W-3||iy>=H-3)continue;float m=mask[iy*W+ix];if(rf()>m)continue;float r=r0*(.7f+rf()*.7f);int R=(int)r+1;for(int j=-R;j<=R;j++)for(int i=-R;i<=R;i++){int a=ix+i,b=iy+j;if(a<0||b<0||a>=W||b>=H)continue;float d=((a-px)*(a-px)+(b-py)*(b-py))/(r*r);if(d<1){float z=sqrtf(1-d)*r;float*p=hgt+b*W+a;if(z>*p)*p=z;}}}}
