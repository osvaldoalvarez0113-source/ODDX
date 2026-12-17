#include <math.h>
#include <stdlib.h>
#include <string.h>
/* recorre en orden; guarda dif general, dif superficie, n de cada uno, ANTES del partido */
typedef struct{double all,s[3],pico;int n,ns[3];int last;int ini;}J;
void elo(int N,int P,const int*w,const int*l,const int*sup,const int*niv,const int*dia,const double*ini,const double*mult,double kM,double off,double ex,double*out){
  J*j=calloc(P,sizeof(J));
  for(int i=0;i<N;i++){J*a=&j[w[i]],*b=&j[l[i]];int s=sup[i],v=niv[i];
    J*z[2]={a,b};for(int q=0;q<2;q++)if(!z[q]->ini){z[q]->ini=1;z[q]->all=ini[v];for(int k=0;k<3;k++)z[q]->s[k]=ini[v];z[q]->last=-9999;z[q]->pico=ini[v];}
    double*o=out+8*i;o[0]=a->all-b->all;o[1]=a->s[s]-b->s[s];o[2]=a->n;o[3]=b->n;o[4]=dia[i]-a->last;o[5]=dia[i]-b->last;o[6]=a->pico-a->all;o[7]=b->pico-b->all;
    double m=mult[v]*kM*250;
    double pa=1/(1+pow(10,-(a->all-b->all)/400)),ps=1/(1+pow(10,-(a->s[s]-b->s[s])/400));
    a->all+=m*pow(a->n+off,-ex)*(1-pa);b->all-=m*pow(b->n+off,-ex)*(1-pa);
    a->s[s]+=m*pow(a->ns[s]+off,-ex)*(1-ps);b->s[s]-=m*pow(b->ns[s]+off,-ex)*(1-ps);
    a->n++;b->n++;a->ns[s]++;b->ns[s]++;a->last=b->last=dia[i];
    if(a->all>a->pico)a->pico=a->all;
  }
  free(j);}
/* saque y resto: puntos ganados al saque ajustados por rival. o: dif (S+R), min n */
void saq(int N,int P,const int*w,const int*l,const int*sup,const double*sw,const double*sl,double k0,double kmin,double*out){
  double*S=calloc(P,8),*R=calloc(P,8);int*n=calloc(P,4);double base[3]={.62,.60,.64};
  for(int i=0;i<N;i++){int a=w[i],b=l[i],s=sup[i];out[2*i]=(S[a]+R[a])-(S[b]+R[b]);out[2*i+1]=n[a]<n[b]?n[a]:n[b];
    if(sw[i]>0){double e1=sw[i]-(base[s]+S[a]-R[b]),e2=sl[i]-(base[s]+S[b]-R[a]);
      double ka=k0/(n[a]+k0/ .2);if(ka<kmin)ka=kmin;double kb=k0/(n[b]+k0/ .2);if(kb<kmin)kb=kmin;
      base[s]+=.002*(e1+e2)/2;S[a]+=ka*e1;R[b]-=kb*e1;S[b]+=kb*e2;R[a]-=ka*e2;n[a]++;n[b]++;}}
  free(S);free(R);free(n);}
