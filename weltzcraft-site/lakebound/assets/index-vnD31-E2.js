(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))n(i);new MutationObserver(i=>{for(const r of i)if(r.type==="childList")for(const a of r.addedNodes)a.tagName==="LINK"&&a.rel==="modulepreload"&&n(a)}).observe(document,{childList:!0,subtree:!0});function t(i){const r={};return i.integrity&&(r.integrity=i.integrity),i.referrerPolicy&&(r.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?r.credentials="include":i.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function n(i){if(i.ep)return;i.ep=!0;const r=t(i);fetch(i.href,r)}})();const Dl="187",zd=0,Lc=1,Bd=2,qs=1,Hd=2,Gs=3,Ui=0,dn=1,Nn=2,Ni=0,Ys=1,Ao=2,Dc=3,Ic=4,Gd=5,ls=100,Vd=101,Wd=102,Xd=103,qd=104,Yd=200,$d=201,Zd=202,Kd=203,du=204,fu=205,Jd=206,Qd=207,jd=208,ef=209,tf=210,nf=211,sf=212,rf=213,af=214,Ro=0,Co=1,Po=2,Qs=3,Lo=4,Do=5,Io=6,No=7,pu=0,of=1,lf=2,Xn=0,Il=1,Nl=2,kl=3,Ta=4,Ul=5,Fl=6,Ol=7,mu=300,fs=301,js=302,Fa=303,Oa=304,er=1e3,ri=1001,ko=1002,Qt=1003,cf=1004,_r=1005,Yt=1006,za=1007,Gn=1008,bn=1009,gu=1010,xu=1011,tr=1012,zl=1013,Yn=1014,kn=1015,on=1016,Bl=1017,Hl=1018,ps=1020,vu=35902,_u=35899,Mu=1021,yu=1022,Vn=1023,Si=1026,_i=1027,Gl=1028,Vl=1029,Fi=1030,Wl=1031,Xl=1033,ea=33776,ta=33777,na=33778,ia=33779,Uo=35840,Fo=35841,Oo=35842,zo=35843,Bo=36196,Ho=37492,Go=37496,Vo=37488,Wo=37489,ca=37490,Xo=37491,qo=37808,Yo=37809,$o=37810,Zo=37811,Ko=37812,Jo=37813,Qo=37814,jo=37815,el=37816,tl=37817,nl=37818,il=37819,sl=37820,rl=37821,al=36492,ol=36494,ll=36495,cl=36283,hl=36284,ha=36285,ul=36286,hf=3200,dl=0,uf=1,vi="",Sn="srgb",ua="srgb-linear",da="linear",yt="srgb",Ba=7680,df=519,ff=512,pf=513,mf=514,Su=515,gf=516,xf=517,bu=518,wu=519,Tu=35044,Nc="300 es",Un=2e3,nr=2001;function vf(s){for(let e=s.length-1;e>=0;--e)if(s[e]>=65535)return!0;return!1}function fa(s){return document.createElementNS("http://www.w3.org/1999/xhtml",s)}function _f(){const s=fa("canvas");return s.style.display="block",s}const kc={};function pa(...s){const e="THREE."+s.shift();console.log(e,...s)}function Eu(s){const e=s[0];if(typeof e=="string"&&e.startsWith("TSL:")){const t=s[1];t&&t.isStackTrace?s[0]+=" "+t.getLocation():s[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return s}function Ve(...s){s=Eu(s);const e="THREE."+s.shift();{const t=s[0];t&&t.isStackTrace?console.warn(t.getError(e)):console.warn(e,...s)}}function ft(...s){s=Eu(s);const e="THREE."+s.shift();{const t=s[0];t&&t.isStackTrace?console.error(t.getError(e)):console.error(e,...s)}}function sa(...s){const e=s.join(" ");e in kc||(kc[e]=!0,Ve(...s))}function Mf(s,e,t){return new Promise(function(n,i){function r(){switch(s.clientWaitSync(e,s.SYNC_FLUSH_COMMANDS_BIT,0)){case s.WAIT_FAILED:i();break;case s.TIMEOUT_EXPIRED:setTimeout(r,t);break;default:n()}}setTimeout(r,t)})}const yf={[Ro]:Ro,[Po]:Io,[Lo]:Lo,[Qs]:Do,[Co]:Co,[Io]:Po,[No]:No,[Do]:Qs};class zi{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});const n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){const n=this._listeners;return n===void 0?!1:n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){const n=this._listeners;if(n===void 0)return;const i=n[e];if(i!==void 0){const r=i.indexOf(t);r!==-1&&i.splice(r,1)}}dispatchEvent(e){const t=this._listeners;if(t===void 0)return;const n=t[e.type];if(n!==void 0){e.target=this;const i=n.slice(0);for(let r=0,a=i.length;r<a;r++)i[r].call(this,e);e.target=null}}}const tn=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];let Uc=1234567;const $s=Math.PI/180,ir=180/Math.PI;function li(){const s=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(tn[s&255]+tn[s>>8&255]+tn[s>>16&255]+tn[s>>24&255]+"-"+tn[e&255]+tn[e>>8&255]+"-"+tn[e>>16&15|64]+tn[e>>24&255]+"-"+tn[t&63|128]+tn[t>>8&255]+"-"+tn[t>>16&255]+tn[t>>24&255]+tn[n&255]+tn[n>>8&255]+tn[n>>16&255]+tn[n>>24&255]).toLowerCase()}function st(s,e,t){return Math.max(e,Math.min(t,s))}function ql(s,e){return(s%e+e)%e}function Sf(s,e,t,n,i){return n+(s-e)*(i-n)/(t-e)}function bf(s,e,t){return s!==e?(t-s)/(e-s):0}function Zs(s,e,t){return(1-t)*s+t*e}function wf(s,e,t,n){return Zs(s,e,1-Math.exp(-t*n))}function Tf(s,e=1){return e-Math.abs(ql(s,e*2)-e)}function Ef(s,e,t){return s<=e?0:s>=t?1:(s=(s-e)/(t-e),s*s*(3-2*s))}function Af(s,e,t){return s<=e?0:s>=t?1:(s=(s-e)/(t-e),s*s*s*(s*(s*6-15)+10))}function Rf(s,e){return s+Math.floor(Math.random()*(e-s+1))}function Cf(s,e){return s+Math.random()*(e-s)}function Pf(s){return s*(.5-Math.random())}function Lf(s){s!==void 0&&(Uc=s);let e=Uc+=1831565813;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}function Df(s){return s*$s}function If(s){return s*ir}function Nf(s){return s>0&&Number.isInteger(s)&&2**Math.round(Math.log2(s))===s}function kf(s){return Math.pow(2,Math.ceil(Math.log(s)/Math.LN2))}function Au(s){return Math.pow(2,Math.floor(Math.log(s)/Math.LN2))}function Uf(s,e,t,n,i){const r=Math.cos,a=Math.sin,o=r(t/2),l=a(t/2),c=r((e+n)/2),h=a((e+n)/2),d=r((e-n)/2),f=a((e-n)/2),u=r((n-e)/2),p=a((n-e)/2);switch(i){case"XYX":s.set(o*h,l*d,l*f,o*c);break;case"YZY":s.set(l*f,o*h,l*d,o*c);break;case"ZXZ":s.set(l*d,l*f,o*h,o*c);break;case"XZX":s.set(o*h,l*p,l*u,o*c);break;case"YXY":s.set(l*u,o*h,l*p,o*c);break;case"ZYZ":s.set(l*p,l*u,o*h,o*c);break;default:Ve("MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+i)}}function Ea(s){switch(s.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function Yl(s,e){if(e.constructor===Float32Array)return s;const t=Ea(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(s/t,-1)}function $l(s,e){if(e.constructor===Float32Array)return s;const t=Ea(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(s*t)}const Mi={DEG2RAD:$s,RAD2DEG:ir,generateUUID:li,clamp:st,euclideanModulo:ql,mapLinear:Sf,inverseLerp:bf,lerp:Zs,damp:wf,pingpong:Tf,smoothstep:Ef,smootherstep:Af,randInt:Rf,randFloat:Cf,randFloatSpread:Pf,seededRandom:Lf,degToRad:Df,radToDeg:If,isPowerOfTwo:Nf,ceilPowerOfTwo:kf,floorPowerOfTwo:Au,setQuaternionFromProperEuler:Uf,normalize:$l,denormalize:Yl},gc=class gc{constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("THREE.Vector2: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){const t=this.x,n=this.y,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6],this.y=i[1]*t+i[4]*n+i[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=st(this.x,e.x,t.x),this.y=st(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=st(this.x,e,t),this.y=st(this.y,e,t),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(st(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){const t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;const n=this.dot(e)/t;return Math.acos(st(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){const t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){const n=Math.cos(t),i=Math.sin(t),r=this.x-e.x,a=this.y-e.y;return this.x=r*n-a*i+e.x,this.y=r*i+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}};gc.prototype.isVector2=!0;let ne=gc;class ci{constructor(e=0,t=0,n=0,i=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=i}static slerpFlat(e,t,n,i,r,a,o){let l=n[i+0],c=n[i+1],h=n[i+2],d=n[i+3],f=r[a+0],u=r[a+1],p=r[a+2],v=r[a+3];if(d!==v||l!==f||c!==u||h!==p){let m=l*f+c*u+h*p+d*v;m<0&&(f=-f,u=-u,p=-p,v=-v,m=-m);let g=1-o;if(m<.9995){const _=Math.acos(m),w=Math.sin(_);g=Math.sin(g*_)/w,o=Math.sin(o*_)/w,l=l*g+f*o,c=c*g+u*o,h=h*g+p*o,d=d*g+v*o}else{l=l*g+f*o,c=c*g+u*o,h=h*g+p*o,d=d*g+v*o;const _=1/Math.sqrt(l*l+c*c+h*h+d*d);l*=_,c*=_,h*=_,d*=_}}e[t]=l,e[t+1]=c,e[t+2]=h,e[t+3]=d}static multiplyQuaternionsFlat(e,t,n,i,r,a){const o=n[i],l=n[i+1],c=n[i+2],h=n[i+3],d=r[a],f=r[a+1],u=r[a+2],p=r[a+3];return e[t]=o*p+h*d+l*u-c*f,e[t+1]=l*p+h*f+c*d-o*u,e[t+2]=c*p+h*u+o*f-l*d,e[t+3]=h*p-o*d-l*f-c*u,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,i){return this._x=e,this._y=t,this._z=n,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){const n=e._x,i=e._y,r=e._z,a=e._order,o=Math.cos,l=Math.sin,c=o(n/2),h=o(i/2),d=o(r/2),f=l(n/2),u=l(i/2),p=l(r/2);switch(a){case"XYZ":this._x=f*h*d+c*u*p,this._y=c*u*d-f*h*p,this._z=c*h*p+f*u*d,this._w=c*h*d-f*u*p;break;case"YXZ":this._x=f*h*d+c*u*p,this._y=c*u*d-f*h*p,this._z=c*h*p-f*u*d,this._w=c*h*d+f*u*p;break;case"ZXY":this._x=f*h*d-c*u*p,this._y=c*u*d+f*h*p,this._z=c*h*p+f*u*d,this._w=c*h*d-f*u*p;break;case"ZYX":this._x=f*h*d-c*u*p,this._y=c*u*d+f*h*p,this._z=c*h*p-f*u*d,this._w=c*h*d+f*u*p;break;case"YZX":this._x=f*h*d+c*u*p,this._y=c*u*d+f*h*p,this._z=c*h*p-f*u*d,this._w=c*h*d-f*u*p;break;case"XZY":this._x=f*h*d-c*u*p,this._y=c*u*d-f*h*p,this._z=c*h*p+f*u*d,this._w=c*h*d+f*u*p;break;default:Ve("Quaternion: .setFromEuler() encountered an unknown order: "+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){const n=t/2,i=Math.sin(n);return this._x=e.x*i,this._y=e.y*i,this._z=e.z*i,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){const t=e.elements,n=t[0],i=t[4],r=t[8],a=t[1],o=t[5],l=t[9],c=t[2],h=t[6],d=t[10],f=n+o+d;if(f>0){const u=.5/Math.sqrt(f+1);this._w=.25/u,this._x=(h-l)*u,this._y=(r-c)*u,this._z=(a-i)*u}else if(n>o&&n>d){const u=2*Math.sqrt(1+n-o-d);this._w=(h-l)/u,this._x=.25*u,this._y=(i+a)/u,this._z=(r+c)/u}else if(o>d){const u=2*Math.sqrt(1+o-n-d);this._w=(r-c)/u,this._x=(i+a)/u,this._y=.25*u,this._z=(l+h)/u}else{const u=2*Math.sqrt(1+d-n-o);this._w=(a-i)/u,this._x=(r+c)/u,this._y=(l+h)/u,this._z=.25*u}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(st(this.dot(e),-1,1)))}rotateTowards(e,t){const n=this.angleTo(e);if(n===0)return this;const i=Math.min(1,t/n);return this.slerp(e,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){const n=e._x,i=e._y,r=e._z,a=e._w,o=t._x,l=t._y,c=t._z,h=t._w;return this._x=n*h+a*o+i*c-r*l,this._y=i*h+a*l+r*o-n*c,this._z=r*h+a*c+n*l-i*o,this._w=a*h-n*o-i*l-r*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,i=e._y,r=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,i=-i,r=-r,a=-a,o=-o);let l=1-t;if(o<.9995){const c=Math.acos(o),h=Math.sin(c);l=Math.sin(l*c)/h,t=Math.sin(t*c)/h,this._x=this._x*l+n*t,this._y=this._y*l+i*t,this._z=this._z*l+r*t,this._w=this._w*l+a*t,this._onChangeCallback()}else this._x=this._x*l+n*t,this._y=this._y*l+i*t,this._z=this._z*l+r*t,this._w=this._w*l+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){const e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),i=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(i*Math.sin(e),i*Math.cos(e),r*Math.sin(t),r*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}const xc=class xc{constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("THREE.Vector3: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(Fc.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(Fc.setFromAxisAngle(e,t))}applyMatrix3(e){const t=this.x,n=this.y,i=this.z,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6]*i,this.y=r[1]*t+r[4]*n+r[7]*i,this.z=r[2]*t+r[5]*n+r[8]*i,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){const t=this.x,n=this.y,i=this.z,r=e.elements,a=1/(r[3]*t+r[7]*n+r[11]*i+r[15]);return this.x=(r[0]*t+r[4]*n+r[8]*i+r[12])*a,this.y=(r[1]*t+r[5]*n+r[9]*i+r[13])*a,this.z=(r[2]*t+r[6]*n+r[10]*i+r[14])*a,this}applyQuaternion(e){const t=this.x,n=this.y,i=this.z,r=e.x,a=e.y,o=e.z,l=e.w,c=2*(a*i-o*n),h=2*(o*t-r*i),d=2*(r*n-a*t);return this.x=t+l*c+a*d-o*h,this.y=n+l*h+o*c-r*d,this.z=i+l*d+r*h-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){const t=this.x,n=this.y,i=this.z,r=e.elements;return this.x=r[0]*t+r[4]*n+r[8]*i,this.y=r[1]*t+r[5]*n+r[9]*i,this.z=r[2]*t+r[6]*n+r[10]*i,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=st(this.x,e.x,t.x),this.y=st(this.y,e.y,t.y),this.z=st(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=st(this.x,e,t),this.y=st(this.y,e,t),this.z=st(this.z,e,t),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(st(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){const n=e.x,i=e.y,r=e.z,a=t.x,o=t.y,l=t.z;return this.x=i*l-r*o,this.y=r*a-n*l,this.z=n*o-i*a,this}projectOnVector(e){const t=e.lengthSq();if(t===0)return this.set(0,0,0);const n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return Ha.copy(this).projectOnVector(e),this.sub(Ha)}reflect(e){return this.sub(Ha.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){const t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;const n=this.dot(e)/t;return Math.acos(st(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){const t=this.x-e.x,n=this.y-e.y,i=this.z-e.z;return t*t+n*n+i*i}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){const i=Math.sin(t)*e;return this.x=i*Math.sin(n),this.y=Math.cos(t)*e,this.z=i*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){const t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){const t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),i=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=i,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){const e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}};xc.prototype.isVector3=!0;let C=xc;const Ha=new C,Fc=new ci,vc=class vc{constructor(e,t,n,i,r,a,o,l,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,i,r,a,o,l,c)}set(e,t,n,i,r,a,o,l,c){const h=this.elements;return h[0]=e,h[1]=i,h[2]=o,h[3]=t,h[4]=r,h[5]=l,h[6]=n,h[7]=a,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){const t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){const t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){const n=e.elements,i=t.elements,r=this.elements,a=n[0],o=n[3],l=n[6],c=n[1],h=n[4],d=n[7],f=n[2],u=n[5],p=n[8],v=i[0],m=i[3],g=i[6],_=i[1],w=i[4],y=i[7],E=i[2],T=i[5],x=i[8];return r[0]=a*v+o*_+l*E,r[3]=a*m+o*w+l*T,r[6]=a*g+o*y+l*x,r[1]=c*v+h*_+d*E,r[4]=c*m+h*w+d*T,r[7]=c*g+h*y+d*x,r[2]=f*v+u*_+p*E,r[5]=f*m+u*w+p*T,r[8]=f*g+u*y+p*x,this}multiplyScalar(e){const t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){const e=this.elements,t=e[0],n=e[1],i=e[2],r=e[3],a=e[4],o=e[5],l=e[6],c=e[7],h=e[8];return t*a*h-t*o*c-n*r*h+n*o*l+i*r*c-i*a*l}invert(){const e=this.elements,t=e[0],n=e[1],i=e[2],r=e[3],a=e[4],o=e[5],l=e[6],c=e[7],h=e[8],d=h*a-o*c,f=o*l-h*r,u=c*r-a*l,p=t*d+n*f+i*u;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);const v=1/p;return e[0]=d*v,e[1]=(i*c-h*n)*v,e[2]=(o*n-i*a)*v,e[3]=f*v,e[4]=(h*t-i*l)*v,e[5]=(i*r-o*t)*v,e[6]=u*v,e[7]=(n*l-c*t)*v,e[8]=(a*t-n*r)*v,this}transpose(){let e;const t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){const t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,i,r,a,o){const l=Math.cos(r),c=Math.sin(r);return this.set(n*l,n*c,-n*(l*a+c*o)+a+e,-i*c,i*l,-i*(-c*a+l*o)+o+t,0,0,1),this}scale(e,t){return sa("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Ga.makeScale(e,t)),this}rotate(e){return sa("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Ga.makeRotation(-e)),this}translate(e,t){return sa("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Ga.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){const t=this.elements,n=e.elements;for(let i=0;i<9;i++)if(t[i]!==n[i])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){const n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}};vc.prototype.isMatrix3=!0;let $e=vc;const Ga=new $e,Oc=new $e().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),zc=new $e().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Ff(){const s={enabled:!0,workingColorSpace:ua,spaces:{},convert:function(i,r,a){return this.enabled===!1||r===a||!r||!a||(this.spaces[r].transfer===yt&&(i.r=ai(i.r),i.g=ai(i.g),i.b=ai(i.b)),this.spaces[r].primaries!==this.spaces[a].primaries&&(i.applyMatrix3(this.spaces[r].toXYZ),i.applyMatrix3(this.spaces[a].fromXYZ)),this.spaces[a].transfer===yt&&(i.r=us(i.r),i.g=us(i.g),i.b=us(i.b))),i},workingToColorSpace:function(i,r){return this.convert(i,this.workingColorSpace,r)},colorSpaceToWorking:function(i,r){return this.convert(i,r,this.workingColorSpace)},getPrimaries:function(i){return this.spaces[i].primaries},getTransfer:function(i){return i===vi?da:this.spaces[i].transfer},getToneMappingMode:function(i){return this.spaces[i].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(i,r=this.workingColorSpace){return i.fromArray(this.spaces[r].luminanceCoefficients)},define:function(i){Object.assign(this.spaces,i)},_getMatrix:function(i,r,a){return i.copy(this.spaces[a].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(i){return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(i=this.workingColorSpace){return this.spaces[i].workingColorSpaceConfig.unpackColorSpace}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],n=[.3127,.329];return s.define({[ua]:{primaries:e,whitePoint:n,transfer:da,toXYZ:Oc,fromXYZ:zc,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:Sn},outputColorSpaceConfig:{drawingBufferColorSpace:Sn}},[Sn]:{primaries:e,whitePoint:n,transfer:yt,toXYZ:Oc,fromXYZ:zc,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:Sn}}}),s}const ht=Ff();function ai(s){return s<.04045?s*.0773993808:Math.pow(s*.9478672986+.0521327014,2.4)}function us(s){return s<.0031308?s*12.92:1.055*Math.pow(s,.41666)-.055}let Vi;class Of{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{Vi===void 0&&(Vi=fa("canvas")),Vi.width=e.width,Vi.height=e.height;const i=Vi.getContext("2d");e instanceof ImageData?i.putImageData(e,0,0):i.drawImage(e,0,0,e.width,e.height),n=Vi}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){const t=fa("canvas");t.width=e.width,t.height=e.height;const n=t.getContext("2d");n.drawImage(e,0,0,e.width,e.height);const i=n.getImageData(0,0,e.width,e.height),r=i.data;for(let a=0;a<r.length;a++)r[a]=ai(r[a]/255)*255;return n.putImageData(i,0,0),t}else if(e.data){const t=e.data.slice(0);for(let n=0;n<t.length;n++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[n]=Math.floor(ai(t[n]/255)*255):t[n]=ai(t[n]);return{data:t,width:e.width,height:e.height}}else return Ve("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}}let zf=0;class Zl{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:zf++}),this.uuid=li(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){const t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t!==null?e.set(t.width||0,t.height||0,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){const t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];const n={uuid:this.uuid,url:""},i=this.data;if(i!==null){let r;if(Array.isArray(i)){r=[];for(let a=0,o=i.length;a<o;a++)i[a].isDataTexture?r.push(Va(i[a].image)):r.push(Va(i[a]))}else r=Va(i);n.url=r}return t||(e.images[this.uuid]=n),n}}function Va(s){return typeof HTMLImageElement<"u"&&s instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&s instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&s instanceof ImageBitmap?Of.getDataURL(s):s.data?{data:Array.from(s.data),width:s.width,height:s.height,type:s.data.constructor.name}:(Ve("Texture: Unable to serialize Texture."),{})}let Bf=0;const Wa=new C;class ln extends zi{constructor(e=ln.DEFAULT_IMAGE,t=ln.DEFAULT_MAPPING,n=ri,i=ri,r=Yt,a=Gn,o=Vn,l=bn,c=ln.DEFAULT_ANISOTROPY,h=vi){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Bf++}),this.uuid=li(),this.name="",this.source=new Zl(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=n,this.wrapT=i,this.magFilter=r,this.minFilter=a,this.anisotropy=c,this.format=o,this.internalFormat=null,this.type=l,this.offset=new ne(0,0),this.repeat=new ne(1,1),this.center=new ne(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new $e,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Wa).x}get height(){return this.source.getSize(Wa).y}get depth(){return this.source.getSize(Wa).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(const t in e){const n=e[t];if(n===void 0){Ve(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}const i=this[t];if(i===void 0){Ve(`Texture.setValues(): property '${t}' does not exist.`);continue}i&&n&&i.isVector2&&n.isVector2||i&&n&&i.isVector3&&n.isVector3||i&&n&&i.isMatrix3&&n.isMatrix3?i.copy(n):this[t]=n}}toJSON(e){const t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];const n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==mu)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case er:e.x=e.x-Math.floor(e.x);break;case ri:e.x=e.x<0?0:1;break;case ko:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case er:e.y=e.y-Math.floor(e.y);break;case ri:e.y=e.y<0?0:1;break;case ko:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}}ln.DEFAULT_IMAGE=null;ln.DEFAULT_MAPPING=mu;ln.DEFAULT_ANISOTROPY=1;const _c=class _c{constructor(e=0,t=0,n=0,i=1){this.x=e,this.y=t,this.z=n,this.w=i}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,i){return this.x=e,this.y=t,this.z=n,this.w=i,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("THREE.Vector4: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){const t=this.x,n=this.y,i=this.z,r=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*i+a[12]*r,this.y=a[1]*t+a[5]*n+a[9]*i+a[13]*r,this.z=a[2]*t+a[6]*n+a[10]*i+a[14]*r,this.w=a[3]*t+a[7]*n+a[11]*i+a[15]*r,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);const t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,i,r;const l=e.elements,c=l[0],h=l[4],d=l[8],f=l[1],u=l[5],p=l[9],v=l[2],m=l[6],g=l[10];if(Math.abs(h-f)<.01&&Math.abs(d-v)<.01&&Math.abs(p-m)<.01){if(Math.abs(h+f)<.1&&Math.abs(d+v)<.1&&Math.abs(p+m)<.1&&Math.abs(c+u+g-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;const w=(c+1)/2,y=(u+1)/2,E=(g+1)/2,T=(h+f)/4,x=(d+v)/4,b=(p+m)/4;return w>y&&w>E?w<.01?(n=0,i=.707106781,r=.707106781):(n=Math.sqrt(w),i=T/n,r=x/n):y>E?y<.01?(n=.707106781,i=0,r=.707106781):(i=Math.sqrt(y),n=T/i,r=b/i):E<.01?(n=.707106781,i=.707106781,r=0):(r=Math.sqrt(E),n=x/r,i=b/r),this.set(n,i,r,t),this}let _=Math.sqrt((m-p)*(m-p)+(d-v)*(d-v)+(f-h)*(f-h));return Math.abs(_)<.001&&(_=1),this.x=(m-p)/_,this.y=(d-v)/_,this.z=(f-h)/_,this.w=Math.acos((c+u+g-1)/2),this}setFromMatrixPosition(e){const t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=st(this.x,e.x,t.x),this.y=st(this.y,e.y,t.y),this.z=st(this.z,e.z,t.z),this.w=st(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=st(this.x,e,t),this.y=st(this.y,e,t),this.z=st(this.z,e,t),this.w=st(this.w,e,t),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(st(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};_c.prototype.isVector4=!0;let Lt=_c;class Hf extends zi{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Yt,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new Lt(0,0,e,t),this.scissorTest=!1,this.viewport=new Lt(0,0,e,t),this.textures=[];const i=n.count;for(let r=0;r<i;r++)this.textures[r]=new ln({width:e,height:t,depth:n.depth}),this.textures[r].isRenderTargetTexture=!0,this.textures[r].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){const t={minFilter:Yt,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let i=0,r=this.textures.length;i<r;i++)this.textures[i].image.width=e,this.textures[i].image.height=t,this.textures[i].image.depth=n,this.textures[i].isData3DTexture!==!0&&(this.textures[i].isArrayTexture=this.textures[i].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;const i=Object.assign({},e.textures[t].image);this.textures[t].source=new Zl(i)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null)if(e.depthTexture.renderTarget===e){const t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture;else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}}class $t extends Hf{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}}class Ru extends ln{constructor(e=null,t=1,n=1,i=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:i},this.magFilter=Qt,this.minFilter=Qt,this.wrapR=ri,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}}class Gf extends ln{constructor(e=null,t=1,n=1,i=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:i},this.magFilter=Qt,this.minFilter=Qt,this.wrapR=ri,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}}const wa=class wa{constructor(e,t,n,i,r,a,o,l,c,h,d,f,u,p,v,m){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,i,r,a,o,l,c,h,d,f,u,p,v,m)}set(e,t,n,i,r,a,o,l,c,h,d,f,u,p,v,m){const g=this.elements;return g[0]=e,g[4]=t,g[8]=n,g[12]=i,g[1]=r,g[5]=a,g[9]=o,g[13]=l,g[2]=c,g[6]=h,g[10]=d,g[14]=f,g[3]=u,g[7]=p,g[11]=v,g[15]=m,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new wa().fromArray(this.elements)}copy(e){const t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){const t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){const t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();const t=this.elements,n=e.elements,i=1/Wi.setFromMatrixColumn(e,0).length(),r=1/Wi.setFromMatrixColumn(e,1).length(),a=1/Wi.setFromMatrixColumn(e,2).length();return t[0]=n[0]*i,t[1]=n[1]*i,t[2]=n[2]*i,t[3]=0,t[4]=n[4]*r,t[5]=n[5]*r,t[6]=n[6]*r,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){const t=this.elements,n=e.x,i=e.y,r=e.z,a=Math.cos(n),o=Math.sin(n),l=Math.cos(i),c=Math.sin(i),h=Math.cos(r),d=Math.sin(r);if(e.order==="XYZ"){const f=a*h,u=a*d,p=o*h,v=o*d;t[0]=l*h,t[4]=-l*d,t[8]=c,t[1]=u+p*c,t[5]=f-v*c,t[9]=-o*l,t[2]=v-f*c,t[6]=p+u*c,t[10]=a*l}else if(e.order==="YXZ"){const f=l*h,u=l*d,p=c*h,v=c*d;t[0]=f+v*o,t[4]=p*o-u,t[8]=a*c,t[1]=a*d,t[5]=a*h,t[9]=-o,t[2]=u*o-p,t[6]=v+f*o,t[10]=a*l}else if(e.order==="ZXY"){const f=l*h,u=l*d,p=c*h,v=c*d;t[0]=f-v*o,t[4]=-a*d,t[8]=p+u*o,t[1]=u+p*o,t[5]=a*h,t[9]=v-f*o,t[2]=-a*c,t[6]=o,t[10]=a*l}else if(e.order==="ZYX"){const f=a*h,u=a*d,p=o*h,v=o*d;t[0]=l*h,t[4]=p*c-u,t[8]=f*c+v,t[1]=l*d,t[5]=v*c+f,t[9]=u*c-p,t[2]=-c,t[6]=o*l,t[10]=a*l}else if(e.order==="YZX"){const f=a*l,u=a*c,p=o*l,v=o*c;t[0]=l*h,t[4]=v-f*d,t[8]=p*d+u,t[1]=d,t[5]=a*h,t[9]=-o*h,t[2]=-c*h,t[6]=u*d+p,t[10]=f-v*d}else if(e.order==="XZY"){const f=a*l,u=a*c,p=o*l,v=o*c;t[0]=l*h,t[4]=-d,t[8]=c*h,t[1]=f*d+v,t[5]=a*h,t[9]=u*d-p,t[2]=p*d-u,t[6]=o*h,t[10]=v*d+f}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(Vf,e,Wf)}lookAt(e,t,n){const i=this.elements;return vn.subVectors(e,t),vn.lengthSq()===0&&(vn.z=1),vn.normalize(),di.crossVectors(n,vn),di.lengthSq()===0&&(Math.abs(n.z)===1?vn.x+=1e-4:vn.z+=1e-4,vn.normalize(),di.crossVectors(n,vn)),di.normalize(),Mr.crossVectors(vn,di),i[0]=di.x,i[4]=Mr.x,i[8]=vn.x,i[1]=di.y,i[5]=Mr.y,i[9]=vn.y,i[2]=di.z,i[6]=Mr.z,i[10]=vn.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){const n=e.elements,i=t.elements,r=this.elements,a=n[0],o=n[4],l=n[8],c=n[12],h=n[1],d=n[5],f=n[9],u=n[13],p=n[2],v=n[6],m=n[10],g=n[14],_=n[3],w=n[7],y=n[11],E=n[15],T=i[0],x=i[4],b=i[8],D=i[12],R=i[1],I=i[5],U=i[9],H=i[13],L=i[2],B=i[6],q=i[10],G=i[14],ie=i[3],X=i[7],j=i[11],te=i[15];return r[0]=a*T+o*R+l*L+c*ie,r[4]=a*x+o*I+l*B+c*X,r[8]=a*b+o*U+l*q+c*j,r[12]=a*D+o*H+l*G+c*te,r[1]=h*T+d*R+f*L+u*ie,r[5]=h*x+d*I+f*B+u*X,r[9]=h*b+d*U+f*q+u*j,r[13]=h*D+d*H+f*G+u*te,r[2]=p*T+v*R+m*L+g*ie,r[6]=p*x+v*I+m*B+g*X,r[10]=p*b+v*U+m*q+g*j,r[14]=p*D+v*H+m*G+g*te,r[3]=_*T+w*R+y*L+E*ie,r[7]=_*x+w*I+y*B+E*X,r[11]=_*b+w*U+y*q+E*j,r[15]=_*D+w*H+y*G+E*te,this}multiplyScalar(e){const t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){const e=this.elements,t=e[0],n=e[4],i=e[8],r=e[12],a=e[1],o=e[5],l=e[9],c=e[13],h=e[2],d=e[6],f=e[10],u=e[14],p=e[3],v=e[7],m=e[11],g=e[15],_=l*u-c*f,w=o*u-c*d,y=o*f-l*d,E=a*u-c*h,T=a*f-l*h,x=a*d-o*h;return t*(v*_-m*w+g*y)-n*(p*_-m*E+g*T)+i*(p*w-v*E+g*x)-r*(p*y-v*T+m*x)}determinantAffine(){const e=this.elements,t=e[0],n=e[4],i=e[8],r=e[1],a=e[5],o=e[9],l=e[2],c=e[6],h=e[10];return t*(a*h-o*c)-n*(r*h-o*l)+i*(r*c-a*l)}transpose(){const e=this.elements;let t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){const i=this.elements;return e.isVector3?(i[12]=e.x,i[13]=e.y,i[14]=e.z):(i[12]=e,i[13]=t,i[14]=n),this}invert(){const e=this.elements,t=e[0],n=e[1],i=e[2],r=e[3],a=e[4],o=e[5],l=e[6],c=e[7],h=e[8],d=e[9],f=e[10],u=e[11],p=e[12],v=e[13],m=e[14],g=e[15],_=t*o-n*a,w=t*l-i*a,y=t*c-r*a,E=n*l-i*o,T=n*c-r*o,x=i*c-r*l,b=h*v-d*p,D=h*m-f*p,R=h*g-u*p,I=d*m-f*v,U=d*g-u*v,H=f*g-u*m,L=_*H-w*U+y*I+E*R-T*D+x*b;if(L===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);const B=1/L;return e[0]=(o*H-l*U+c*I)*B,e[1]=(i*U-n*H-r*I)*B,e[2]=(v*x-m*T+g*E)*B,e[3]=(f*T-d*x-u*E)*B,e[4]=(l*R-a*H-c*D)*B,e[5]=(t*H-i*R+r*D)*B,e[6]=(m*y-p*x-g*w)*B,e[7]=(h*x-f*y+u*w)*B,e[8]=(a*U-o*R+c*b)*B,e[9]=(n*R-t*U-r*b)*B,e[10]=(p*T-v*y+g*_)*B,e[11]=(d*y-h*T-u*_)*B,e[12]=(o*D-a*I-l*b)*B,e[13]=(t*I-n*D+i*b)*B,e[14]=(v*w-p*E-m*_)*B,e[15]=(h*E-d*w+f*_)*B,this}scale(e){const t=this.elements,n=e.x,i=e.y,r=e.z;return t[0]*=n,t[4]*=i,t[8]*=r,t[1]*=n,t[5]*=i,t[9]*=r,t[2]*=n,t[6]*=i,t[10]*=r,t[3]*=n,t[7]*=i,t[11]*=r,this}getMaxScaleOnAxis(){const e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],i=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,i))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){const t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){const n=Math.cos(t),i=Math.sin(t),r=1-n,a=e.x,o=e.y,l=e.z,c=r*a,h=r*o;return this.set(c*a+n,c*o-i*l,c*l+i*o,0,c*o+i*l,h*o+n,h*l-i*a,0,c*l-i*o,h*l+i*a,r*l*l+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,i,r,a){return this.set(1,n,r,0,e,1,a,0,t,i,1,0,0,0,0,1),this}compose(e,t,n){const i=this.elements,r=t._x,a=t._y,o=t._z,l=t._w,c=r+r,h=a+a,d=o+o,f=r*c,u=r*h,p=r*d,v=a*h,m=a*d,g=o*d,_=l*c,w=l*h,y=l*d,E=n.x,T=n.y,x=n.z;return i[0]=(1-(v+g))*E,i[1]=(u+y)*E,i[2]=(p-w)*E,i[3]=0,i[4]=(u-y)*T,i[5]=(1-(f+g))*T,i[6]=(m+_)*T,i[7]=0,i[8]=(p+w)*x,i[9]=(m-_)*x,i[10]=(1-(f+v))*x,i[11]=0,i[12]=e.x,i[13]=e.y,i[14]=e.z,i[15]=1,this}decompose(e,t,n){const i=this.elements;e.x=i[12],e.y=i[13],e.z=i[14];const r=this.determinantAffine();if(r===0)return n.set(1,1,1),t.identity(),this;let a=Wi.set(i[0],i[1],i[2]).length();const o=Wi.set(i[4],i[5],i[6]).length(),l=Wi.set(i[8],i[9],i[10]).length();r<0&&(a=-a),Pn.copy(this);const c=1/a,h=1/o,d=1/l;return Pn.elements[0]*=c,Pn.elements[1]*=c,Pn.elements[2]*=c,Pn.elements[4]*=h,Pn.elements[5]*=h,Pn.elements[6]*=h,Pn.elements[8]*=d,Pn.elements[9]*=d,Pn.elements[10]*=d,t.setFromRotationMatrix(Pn),n.x=a,n.y=o,n.z=l,this}makePerspective(e,t,n,i,r,a,o=Un,l=!1){const c=this.elements,h=2*r/(t-e),d=2*r/(n-i),f=(t+e)/(t-e),u=(n+i)/(n-i);let p,v;if(l)p=r/(a-r),v=a*r/(a-r);else if(o===Un)p=-(a+r)/(a-r),v=-2*a*r/(a-r);else if(o===nr)p=-a/(a-r),v=-a*r/(a-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return c[0]=h,c[4]=0,c[8]=f,c[12]=0,c[1]=0,c[5]=d,c[9]=u,c[13]=0,c[2]=0,c[6]=0,c[10]=p,c[14]=v,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,i,r,a,o=Un,l=!1){const c=this.elements,h=2/(t-e),d=2/(n-i),f=-(t+e)/(t-e),u=-(n+i)/(n-i);let p,v;if(l)p=1/(a-r),v=a/(a-r);else if(o===Un)p=-2/(a-r),v=-(a+r)/(a-r);else if(o===nr)p=-1/(a-r),v=-r/(a-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return c[0]=h,c[4]=0,c[8]=0,c[12]=f,c[1]=0,c[5]=d,c[9]=0,c[13]=u,c[2]=0,c[6]=0,c[10]=p,c[14]=v,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){const t=this.elements,n=e.elements;for(let i=0;i<16;i++)if(t[i]!==n[i])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){const n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}};wa.prototype.isMatrix4=!0;let dt=wa;const Wi=new C,Pn=new dt,Vf=new C(0,0,0),Wf=new C(1,1,1),di=new C,Mr=new C,vn=new C,Bc=new dt,Hc=new ci;class $n{constructor(e=0,t=0,n=0,i=$n.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=n,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,i=this._order){return this._x=e,this._y=t,this._z=n,this._order=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){const i=e.elements,r=i[0],a=i[4],o=i[8],l=i[1],c=i[5],h=i[9],d=i[2],f=i[6],u=i[10];switch(t){case"XYZ":this._y=Math.asin(st(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-h,u),this._z=Math.atan2(-a,r)):(this._x=Math.atan2(f,c),this._z=0);break;case"YXZ":this._x=Math.asin(-st(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(o,u),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-d,r),this._z=0);break;case"ZXY":this._x=Math.asin(st(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(-d,u),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-st(d,-1,1)),Math.abs(d)<.9999999?(this._x=Math.atan2(f,u),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-a,c));break;case"YZX":this._z=Math.asin(st(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-d,r)):(this._x=0,this._y=Math.atan2(o,u));break;case"XZY":this._z=Math.asin(-st(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(f,c),this._y=Math.atan2(o,r)):(this._x=Math.atan2(-h,u),this._y=0);break;default:Ve("Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return Bc.makeRotationFromQuaternion(e),this.setFromRotationMatrix(Bc,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return Hc.setFromEuler(this),this.setFromQuaternion(Hc,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}$n.DEFAULT_ORDER="XYZ";class Kl{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}}let Xf=0;const Gc=new C,Xi=new ci,Jn=new dt,yr=new C,Es=new C,qf=new C,Yf=new ci,Vc=new C(1,0,0),Wc=new C(0,1,0),Xc=new C(0,0,1),qc={type:"added"},$f={type:"removed"},qi={type:"childadded",child:null},Xa={type:"childremoved",child:null};class Ht extends zi{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Xf++}),this.uuid=li(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=Ht.DEFAULT_UP.clone();const e=new C,t=new $n,n=new ci,i=new C(1,1,1);function r(){n.setFromEuler(t,!1)}function a(){t.setFromQuaternion(n,void 0,!1)}t._onChange(r),n._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new dt},normalMatrix:{value:new $e}}),this.matrix=new dt,this.matrixWorld=new dt,this.matrixAutoUpdate=Ht.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=Ht.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Kl,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Xi.setFromAxisAngle(e,t),this.quaternion.multiply(Xi),this}rotateOnWorldAxis(e,t){return Xi.setFromAxisAngle(e,t),this.quaternion.premultiply(Xi),this}rotateX(e){return this.rotateOnAxis(Vc,e)}rotateY(e){return this.rotateOnAxis(Wc,e)}rotateZ(e){return this.rotateOnAxis(Xc,e)}translateOnAxis(e,t){return Gc.copy(e).applyQuaternion(this.quaternion),this.position.add(Gc.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(Vc,e)}translateY(e){return this.translateOnAxis(Wc,e)}translateZ(e){return this.translateOnAxis(Xc,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(Jn.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?yr.copy(e):yr.set(e,t,n);const i=this.parent;this.updateWorldMatrix(!0,!1),Es.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Jn.lookAt(Es,yr,this.up):Jn.lookAt(yr,Es,this.up),this.quaternion.setFromRotationMatrix(Jn),i&&(Jn.extractRotation(i.matrixWorld),Xi.setFromRotationMatrix(Jn),this.quaternion.premultiply(Xi.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(ft("Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(qc),qi.child=e,this.dispatchEvent(qi),qi.child=null):ft("Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}const t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent($f),Xa.child=e,this.dispatchEvent(Xa),Xa.child=null),this}removeFromParent(){const e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),Jn.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),Jn.multiply(e.parent.matrixWorld)),e.applyMatrix4(Jn),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(qc),qi.child=e,this.dispatchEvent(qi),qi.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,i=this.children.length;n<i;n++){const a=this.children[n].getObjectByProperty(e,t);if(a!==void 0)return a}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);const i=this.children;for(let r=0,a=i.length;r<a;r++)i[r].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Es,e,qf),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Es,Yf,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);const t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);const t=this.children;for(let n=0,i=t.length;n<i;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);const t=this.children;for(let n=0,i=t.length;n<i;n++)t[n].traverseVisible(e)}traverseAncestors(e){const t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);const e=this.pivot;if(e!==null){const t=e.x,n=e.y,i=e.z,r=this.matrix.elements;r[12]+=t-r[0]*t-r[4]*n-r[8]*i,r[13]+=n-r[1]*t-r[5]*n-r[9]*i,r[14]+=i-r[2]*t-r[6]*n-r[10]*i}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);const t=this.children;for(let n=0,i=t.length;n<i;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){const i=this.parent;if(e===!0&&i!==null&&i.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){const r=this.children;for(let a=0,o=r.length;a<o;a++)r[a].updateWorldMatrix(!1,!0,n)}}toJSON(e){const t=e===void 0||typeof e=="string",n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});const i={};i.uuid=this.uuid,i.type=this.type,i.name=this.name,i.castShadow=this.castShadow,i.receiveShadow=this.receiveShadow,i.visible=this.visible,i.frustumCulled=this.frustumCulled,i.renderOrder=this.renderOrder,i.static=this.static,i.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(i.userData=this.userData),i.layers=this.layers.mask,i.matrix=this.matrix.toArray(),i.up=this.up.toArray(),this.pivot!==null&&(i.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(i.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(i.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(i.type="InstancedMesh",i.count=this.count,i.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(i.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(i.type="BatchedMesh",i.perObjectFrustumCulled=this.perObjectFrustumCulled,i.sortObjects=this.sortObjects,i.drawRanges=this._drawRanges,i.reservedRanges=this._reservedRanges,i.geometryInfo=this._geometryInfo.map(o=>({...o,boundingBox:o.boundingBox?o.boundingBox.toJSON():void 0,boundingSphere:o.boundingSphere?o.boundingSphere.toJSON():void 0})),i.instanceInfo=this._instanceInfo.map(o=>({...o})),i.availableInstanceIds=this._availableInstanceIds.slice(),i.availableGeometryIds=this._availableGeometryIds.slice(),i.nextIndexStart=this._nextIndexStart,i.nextVertexStart=this._nextVertexStart,i.geometryCount=this._geometryCount,i.maxInstanceCount=this._maxInstanceCount,i.maxVertexCount=this._maxVertexCount,i.maxIndexCount=this._maxIndexCount,i.geometryInitialized=this._geometryInitialized,i.matricesTexture=this._matricesTexture.toJSON(e),i.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(i.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(i.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(i.boundingBox=this.boundingBox.toJSON()));function r(o,l){return o[l.uuid]===void 0&&(o[l.uuid]=l.toJSON(e)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?i.background=this.background.toJSON():this.background.isTexture&&(i.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(i.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){i.geometry=r(e.geometries,this.geometry);const o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){const l=o.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){const d=l[c];r(e.shapes,d)}else r(e.shapes,l)}}if(this.isSkinnedMesh&&(i.bindMode=this.bindMode,i.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(e.skeletons,this.skeleton),i.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){const o=[];for(let l=0,c=this.material.length;l<c;l++)o.push(r(e.materials,this.material[l]));i.material=o}else i.material=r(e.materials,this.material);if(this.children.length>0){i.children=[];for(let o=0;o<this.children.length;o++)i.children.push(this.children[o].toJSON(e).object)}if(this.animations.length>0){i.animations=[];for(let o=0;o<this.animations.length;o++){const l=this.animations[o];i.animations.push(r(e.animations,l))}}if(t){const o=a(e.geometries),l=a(e.materials),c=a(e.textures),h=a(e.images),d=a(e.shapes),f=a(e.skeletons),u=a(e.animations),p=a(e.nodes);o.length>0&&(n.geometries=o),l.length>0&&(n.materials=l),c.length>0&&(n.textures=c),h.length>0&&(n.images=h),d.length>0&&(n.shapes=d),f.length>0&&(n.skeletons=f),u.length>0&&(n.animations=u),p.length>0&&(n.nodes=p)}return n.object=i,n;function a(o){const l=[];for(const c in o){const h=o[c];delete h.metadata,l.push(h)}return l}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot!==null?e.pivot.clone():null,this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let n=0;n<e.children.length;n++){const i=e.children[n];this.add(i.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}}Ht.DEFAULT_UP=new C(0,1,0);Ht.DEFAULT_MATRIX_AUTO_UPDATE=!0;Ht.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;class Qe extends Ht{constructor(){super(),this.isGroup=!0,this.type="Group"}}const Zf={type:"move"};class qa{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Qe,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Qe,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new C,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new C),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Qe,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new C,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new C,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){const t=this._hand;if(t)for(const n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let i=null,r=null,a=null;const o=this._targetRay,l=this._grip,c=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(c&&e.hand){a=!0;for(const v of e.hand.values()){const m=t.getJointPose(v,n),g=this._getHandJoint(c,v);m!==null&&(g.matrix.fromArray(m.transform.matrix),g.matrix.decompose(g.position,g.quaternion,g.scale),g.matrixWorldNeedsUpdate=!0,g.jointRadius=m.radius),g.visible=m!==null}const h=c.joints["index-finger-tip"],d=c.joints["thumb-tip"],f=h.position.distanceTo(d.position),u=.02,p=.005;c.inputState.pinching&&f>u+p?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!c.inputState.pinching&&f<=u-p&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else l!==null&&e.gripSpace&&(r=t.getPose(e.gripSpace,n),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.quaternion,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1,l.eventsEnabled&&l.dispatchEvent({type:"gripUpdated",data:e,target:this})));o!==null&&(i=t.getPose(e.targetRaySpace,n),i===null&&r!==null&&(i=r),i!==null&&(o.matrix.fromArray(i.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,i.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(i.linearVelocity)):o.hasLinearVelocity=!1,i.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(i.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(Zf)))}return o!==null&&(o.visible=i!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){const n=new Qe;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}}const Cu={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},fi={h:0,s:0,l:0},Sr={h:0,s:0,l:0};function Ya(s,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?s+(e-s)*6*t:t<1/2?e:t<2/3?s+(e-s)*6*(2/3-t):s}class Re{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){const i=e;i&&i.isColor?this.copy(i):typeof i=="number"?this.setHex(i):typeof i=="string"&&this.setStyle(i)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=Sn){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,ht.colorSpaceToWorking(this,t),this}setRGB(e,t,n,i=ht.workingColorSpace){return this.r=e,this.g=t,this.b=n,ht.colorSpaceToWorking(this,i),this}setHSL(e,t,n,i=ht.workingColorSpace){if(e=ql(e,1),t=st(t,0,1),n=st(n,0,1),t===0)this.r=this.g=this.b=n;else{const r=n<=.5?n*(1+t):n+t-n*t,a=2*n-r;this.r=Ya(a,r,e+1/3),this.g=Ya(a,r,e),this.b=Ya(a,r,e-1/3)}return ht.colorSpaceToWorking(this,i),this}setStyle(e,t=Sn){function n(r){r!==void 0&&parseFloat(r)<1&&Ve("Color: Alpha component of "+e+" will be ignored.")}let i;if(i=/^(\w+)\(([^\)]*)\)/.exec(e)){let r;const a=i[1],o=i[2];switch(a){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,t);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,t);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,t);break;default:Ve("Color: Unknown color model "+e)}}else if(i=/^\#([A-Fa-f\d]+)$/.exec(e)){const r=i[1],a=r.length;if(a===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,t);if(a===6)return this.setHex(parseInt(r,16),t);Ve("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=Sn){const n=Cu[e.toLowerCase()];return n!==void 0?this.setHex(n,t):Ve("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=ai(e.r),this.g=ai(e.g),this.b=ai(e.b),this}copyLinearToSRGB(e){return this.r=us(e.r),this.g=us(e.g),this.b=us(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=Sn){return ht.workingToColorSpace(nn.copy(this),e),Math.round(st(nn.r*255,0,255))*65536+Math.round(st(nn.g*255,0,255))*256+Math.round(st(nn.b*255,0,255))}getHexString(e=Sn){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=ht.workingColorSpace){ht.workingToColorSpace(nn.copy(this),t);const n=nn.r,i=nn.g,r=nn.b,a=Math.max(n,i,r),o=Math.min(n,i,r);let l,c;const h=(o+a)/2;if(o===a)l=0,c=0;else{const d=a-o;switch(c=h<=.5?d/(a+o):d/(2-a-o),a){case n:l=(i-r)/d+(i<r?6:0);break;case i:l=(r-n)/d+2;break;case r:l=(n-i)/d+4;break}l/=6}return e.h=l,e.s=c,e.l=h,e}getRGB(e,t=ht.workingColorSpace){return ht.workingToColorSpace(nn.copy(this),t),e.r=nn.r,e.g=nn.g,e.b=nn.b,e}getStyle(e=Sn){ht.workingToColorSpace(nn.copy(this),e);const t=nn.r,n=nn.g,i=nn.b;return e!==Sn?`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${i.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(i*255)})`}offsetHSL(e,t,n){return this.getHSL(fi),this.setHSL(fi.h+e,fi.s+t,fi.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(fi),e.getHSL(Sr);const n=Zs(fi.h,Sr.h,t),i=Zs(fi.s,Sr.s,t),r=Zs(fi.l,Sr.l,t);return this.setHSL(n,i,r),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){const t=this.r,n=this.g,i=this.b,r=e.elements;return this.r=r[0]*t+r[3]*n+r[6]*i,this.g=r[1]*t+r[4]*n+r[7]*i,this.b=r[2]*t+r[5]*n+r[8]*i,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}const nn=new Re;Re.NAMES=Cu;class Jl{constructor(e,t=25e-5){this.isFogExp2=!0,this.name="",this.color=new Re(e),this.density=t}clone(){return new Jl(this.color,this.density)}toJSON(){return{type:"FogExp2",name:this.name,color:this.color.getHex(),density:this.density}}}class fl extends Ht{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new $n,this.environmentIntensity=1,this.environmentRotation=new $n,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background!==null?e.background.clone():null,this.environment=e.environment!==null?e.environment.clone():null,this.fog=e.fog!==null?e.fog.clone():null,this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial!==null?e.overrideMaterial.clone():null,this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){const t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}}const Ln=new C,Qn=new C,$a=new C,jn=new C,Yi=new C,$i=new C,Yc=new C,Za=new C,Ka=new C,Ja=new C,Qa=new Lt,ja=new Lt,eo=new Lt;class Rn{constructor(e=new C,t=new C,n=new C){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,i){i.subVectors(n,t),Ln.subVectors(e,t),i.cross(Ln);const r=i.lengthSq();return r>0?i.multiplyScalar(1/Math.sqrt(r)):i.set(0,0,0)}static getBarycoord(e,t,n,i,r){Ln.subVectors(i,t),Qn.subVectors(n,t),$a.subVectors(e,t);const a=Ln.dot(Ln),o=Ln.dot(Qn),l=Ln.dot($a),c=Qn.dot(Qn),h=Qn.dot($a),d=a*c-o*o;if(d===0)return r.set(0,0,0),null;const f=1/d,u=(c*l-o*h)*f,p=(a*h-o*l)*f;return r.set(1-u-p,p,u)}static containsPoint(e,t,n,i){return this.getBarycoord(e,t,n,i,jn)===null?!1:jn.x>=0&&jn.y>=0&&jn.x+jn.y<=1}static getInterpolation(e,t,n,i,r,a,o,l){return this.getBarycoord(e,t,n,i,jn)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,jn.x),l.addScaledVector(a,jn.y),l.addScaledVector(o,jn.z),l)}static getInterpolatedAttribute(e,t,n,i,r,a){return Qa.setScalar(0),ja.setScalar(0),eo.setScalar(0),Qa.fromBufferAttribute(e,t),ja.fromBufferAttribute(e,n),eo.fromBufferAttribute(e,i),a.setScalar(0),a.addScaledVector(Qa,r.x),a.addScaledVector(ja,r.y),a.addScaledVector(eo,r.z),a}static isFrontFacing(e,t,n,i){return Ln.subVectors(n,t),Qn.subVectors(e,t),Ln.cross(Qn).dot(i)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,i){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[i]),this}setFromAttributeAndIndices(e,t,n,i){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,i),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return Ln.subVectors(this.c,this.b),Qn.subVectors(this.a,this.b),Ln.cross(Qn).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return Rn.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return Rn.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,n,i,r){return Rn.getInterpolation(e,this.a,this.b,this.c,t,n,i,r)}containsPoint(e){return Rn.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return Rn.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){const n=this.a,i=this.b,r=this.c;let a,o;Yi.subVectors(i,n),$i.subVectors(r,n),Za.subVectors(e,n);const l=Yi.dot(Za),c=$i.dot(Za);if(l<=0&&c<=0)return t.copy(n);Ka.subVectors(e,i);const h=Yi.dot(Ka),d=$i.dot(Ka);if(h>=0&&d<=h)return t.copy(i);const f=l*d-h*c;if(f<=0&&l>=0&&h<=0&&l-h>0)return a=l/(l-h),t.copy(n).addScaledVector(Yi,a);Ja.subVectors(e,r);const u=Yi.dot(Ja),p=$i.dot(Ja);if(p>=0&&u<=p)return t.copy(r);const v=u*c-l*p;if(v<=0&&c>=0&&p<=0)return o=c/(c-p),t.copy(n).addScaledVector($i,o);const m=h*p-u*d;if(m<=0&&d-h>=0&&u-p>=0)return Yc.subVectors(r,i),o=(d-h)/(d-h+(u-p)),t.copy(i).addScaledVector(Yc,o);const g=1/(m+v+f);return a=v*g,o=f*g,t.copy(n).addScaledVector(Yi,a).addScaledVector($i,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}}class wi{constructor(e=new C(1/0,1/0,1/0),t=new C(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(Dn.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(Dn.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){const n=Dn.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);const n=e.geometry;if(n!==void 0){const r=n.getAttribute("position");if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let a=0,o=r.count;a<o;a++)e.isMesh===!0?e.getVertexPosition(a,Dn):Dn.fromBufferAttribute(r,a),Dn.applyMatrix4(e.matrixWorld),this.expandByPoint(Dn);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),br.copy(e.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),br.copy(n.boundingBox)),br.applyMatrix4(e.matrixWorld),this.union(br)}const i=e.children;for(let r=0,a=i.length;r<a;r++)this.expandByObject(i[r],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,Dn),Dn.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(As),wr.subVectors(this.max,As),Zi.subVectors(e.a,As),Ki.subVectors(e.b,As),Ji.subVectors(e.c,As),pi.subVectors(Ki,Zi),mi.subVectors(Ji,Ki),Ci.subVectors(Zi,Ji);let t=[0,-pi.z,pi.y,0,-mi.z,mi.y,0,-Ci.z,Ci.y,pi.z,0,-pi.x,mi.z,0,-mi.x,Ci.z,0,-Ci.x,-pi.y,pi.x,0,-mi.y,mi.x,0,-Ci.y,Ci.x,0];return!to(t,Zi,Ki,Ji,wr)||(t=[1,0,0,0,1,0,0,0,1],!to(t,Zi,Ki,Ji,wr))?!1:(Tr.crossVectors(pi,mi),t=[Tr.x,Tr.y,Tr.z],to(t,Zi,Ki,Ji,wr))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,Dn).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(Dn).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(ei[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),ei[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),ei[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),ei[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),ei[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),ei[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),ei[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),ei[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(ei),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}}const ei=[new C,new C,new C,new C,new C,new C,new C,new C],Dn=new C,br=new wi,Zi=new C,Ki=new C,Ji=new C,pi=new C,mi=new C,Ci=new C,As=new C,wr=new C,Tr=new C,Pi=new C;function to(s,e,t,n,i){for(let r=0,a=s.length-3;r<=a;r+=3){Pi.fromArray(s,r);const o=i.x*Math.abs(Pi.x)+i.y*Math.abs(Pi.y)+i.z*Math.abs(Pi.z),l=e.dot(Pi),c=t.dot(Pi),h=n.dot(Pi);if(Math.max(-Math.max(l,c,h),Math.min(l,c,h))>o)return!1}return!0}const Ft=new C,Er=new ne;let Kf=0;class gn extends zi{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Kf++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=n,this.usage=Tu,this.updateRanges=[],this.gpuType=kn,this.version=0,this._normalizationScale=e!==void 0?Ea(e):void 0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let i=0,r=this.itemSize;i<r;i++)this.array[e+i]=t.array[n+i];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)Er.fromBufferAttribute(this,t),Er.applyMatrix3(e),this.setXY(t,Er.x,Er.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)Ft.fromBufferAttribute(this,t),Ft.applyMatrix3(e),this.setXYZ(t,Ft.x,Ft.y,Ft.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)Ft.fromBufferAttribute(this,t),Ft.applyMatrix4(e),this.setXYZ(t,Ft.x,Ft.y,Ft.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)Ft.fromBufferAttribute(this,t),Ft.applyNormalMatrix(e),this.setXYZ(t,Ft.x,Ft.y,Ft.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)Ft.fromBufferAttribute(this,t),Ft.transformDirection(e),this.setXYZ(t,Ft.x,Ft.y,Ft.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,i){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),i=this._normalize(i)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=i,this}setXYZW(e,t,n,i,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),i=this._normalize(i),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=i,this.array[e+3]=r,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){const e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(e){const t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):Yl(e,this.array)}_normalize(e){const t=this._normalizationScale;return t!==void 0?Math.round(e*t):$l(e,this.array)}}class Pu extends gn{constructor(e,t,n){super(new Uint16Array(e),t,n)}}class Lu extends gn{constructor(e,t,n){super(new Uint32Array(e),t,n)}}class vt extends gn{constructor(e,t,n){super(new Float32Array(e),t,n)}}const Jf=new wi,Rs=new C,no=new C;class Ss{constructor(e=new C,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){const n=this.center;t!==void 0?n.copy(t):Jf.setFromPoints(e).getCenter(n);let i=0;for(let r=0,a=e.length;r<a;r++)i=Math.max(i,n.distanceToSquared(e[r]));return this.radius=Math.sqrt(i),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){const t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){const n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Rs.subVectors(e,this.center);const t=Rs.lengthSq();if(t>this.radius*this.radius){const n=Math.sqrt(t),i=(n-this.radius)*.5;this.center.addScaledVector(Rs,i/n),this.radius+=i}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(no.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Rs.copy(e.center).add(no)),this.expandByPoint(Rs.copy(e.center).sub(no))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}}let Qf=0;const Tn=new dt,io=new Ht,Qi=new C,_n=new wi,Cs=new wi,qt=new C;class zt extends zi{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Qf++}),this.uuid=li(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(vf(e)?Lu:Pu)(e,1):this.index=e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){const t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);const n=this.attributes.normal;if(n!==void 0){const r=new $e().getNormalMatrix(e);n.applyNormalMatrix(r),n.needsUpdate=!0}const i=this.attributes.tangent;return i!==void 0&&(i.transformDirection(e),i.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return Tn.makeRotationFromQuaternion(e),this.applyMatrix4(Tn),this}rotateX(e){return Tn.makeRotationX(e),this.applyMatrix4(Tn),this}rotateY(e){return Tn.makeRotationY(e),this.applyMatrix4(Tn),this}rotateZ(e){return Tn.makeRotationZ(e),this.applyMatrix4(Tn),this}translate(e,t,n){return Tn.makeTranslation(e,t,n),this.applyMatrix4(Tn),this}scale(e,t,n){return Tn.makeScale(e,t,n),this.applyMatrix4(Tn),this}lookAt(e){return io.lookAt(e),io.updateMatrix(),this.applyMatrix4(io.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Qi).negate(),this.translate(Qi.x,Qi.y,Qi.z),this}setFromPoints(e){const t=this.getAttribute("position");if(t===void 0){const n=[];for(let i=0,r=e.length;i<r;i++){const a=e[i];n.push(a.x,a.y,a.z||0)}this.setAttribute("position",new vt(n,3))}else{const n=Math.min(e.length,t.count);for(let i=0;i<n;i++){const r=e[i];t.setXYZ(i,r.x,r.y,r.z||0)}e.length>t.count&&Ve("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new wi);const e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){ft("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new C(-1/0,-1/0,-1/0),new C(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let n=0,i=t.length;n<i;n++){const r=t[n];_n.setFromBufferAttribute(r),this.morphTargetsRelative?(qt.addVectors(this.boundingBox.min,_n.min),this.boundingBox.expandByPoint(qt),qt.addVectors(this.boundingBox.max,_n.max),this.boundingBox.expandByPoint(qt)):(this.boundingBox.expandByPoint(_n.min),this.boundingBox.expandByPoint(_n.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&ft('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Ss);const e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){ft("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new C,1/0);return}if(e){const n=this.boundingSphere.center;if(_n.setFromBufferAttribute(e),t)for(let r=0,a=t.length;r<a;r++){const o=t[r];Cs.setFromBufferAttribute(o),this.morphTargetsRelative?(qt.addVectors(_n.min,Cs.min),_n.expandByPoint(qt),qt.addVectors(_n.max,Cs.max),_n.expandByPoint(qt)):(_n.expandByPoint(Cs.min),_n.expandByPoint(Cs.max))}_n.getCenter(n);let i=0;for(let r=0,a=e.count;r<a;r++)qt.fromBufferAttribute(e,r),i=Math.max(i,n.distanceToSquared(qt));if(t)for(let r=0,a=t.length;r<a;r++){const o=t[r],l=this.morphTargetsRelative;for(let c=0,h=o.count;c<h;c++)qt.fromBufferAttribute(o,c),l&&(Qi.fromBufferAttribute(e,c),qt.add(Qi)),i=Math.max(i,n.distanceToSquared(qt))}this.boundingSphere.radius=Math.sqrt(i),isNaN(this.boundingSphere.radius)&&ft('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){const e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){ft("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}const n=t.position,i=t.normal,r=t.uv;let a=this.getAttribute("tangent");(a===void 0||a.count!==n.count)&&(a=new gn(new Float32Array(4*n.count),4),this.setAttribute("tangent",a));const o=[],l=[],c=new Uint8Array(n.count);for(let D=0;D<n.count;D++)o[D]=new C,l[D]=new C;const h=new C,d=new C,f=new C,u=new ne,p=new ne,v=new ne,m=new C,g=new C;function _(D,R,I){c[D]=c[R]=c[I]=1,h.fromBufferAttribute(n,D),d.fromBufferAttribute(n,R),f.fromBufferAttribute(n,I),u.fromBufferAttribute(r,D),p.fromBufferAttribute(r,R),v.fromBufferAttribute(r,I),d.sub(h),f.sub(h),p.sub(u),v.sub(u);const U=1/(p.x*v.y-v.x*p.y);isFinite(U)&&(m.copy(d).multiplyScalar(v.y).addScaledVector(f,-p.y).multiplyScalar(U),g.copy(f).multiplyScalar(p.x).addScaledVector(d,-v.x).multiplyScalar(U),o[D].add(m),o[R].add(m),o[I].add(m),l[D].add(g),l[R].add(g),l[I].add(g))}let w=this.groups;w.length===0&&(w=[{start:0,count:e.count}]);for(let D=0,R=w.length;D<R;++D){const I=w[D],U=I.start,H=I.count;for(let L=U,B=U+H;L<B;L+=3)_(e.getX(L+0),e.getX(L+1),e.getX(L+2))}const y=new C,E=new C,T=new C,x=new C;function b(D){T.fromBufferAttribute(i,D),x.copy(T);const R=o[D];y.copy(R),y.sub(T.multiplyScalar(T.dot(R))).normalize(),E.crossVectors(x,R);const U=E.dot(l[D])<0?-1:1;a.setXYZW(D,y.x,y.y,y.z,U)}for(let D=0,R=n.count;D<R;++D)c[D]&&b(D);this._transformed=!0}computeVertexNormals(){const e=this.index,t=this.getAttribute("position");if(t!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==t.count)n=new gn(new Float32Array(t.count*3),3),this.setAttribute("normal",n);else for(let f=0,u=n.count;f<u;f++)n.setXYZ(f,0,0,0);const i=new C,r=new C,a=new C,o=new C,l=new C,c=new C,h=new C,d=new C;if(e)for(let f=0,u=e.count;f<u;f+=3){const p=e.getX(f+0),v=e.getX(f+1),m=e.getX(f+2);i.fromBufferAttribute(t,p),r.fromBufferAttribute(t,v),a.fromBufferAttribute(t,m),h.subVectors(a,r),d.subVectors(i,r),h.cross(d),o.fromBufferAttribute(n,p),l.fromBufferAttribute(n,v),c.fromBufferAttribute(n,m),o.add(h),l.add(h),c.add(h),n.setXYZ(p,o.x,o.y,o.z),n.setXYZ(v,l.x,l.y,l.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let f=0,u=t.count;f<u;f+=3)i.fromBufferAttribute(t,f+0),r.fromBufferAttribute(t,f+1),a.fromBufferAttribute(t,f+2),h.subVectors(a,r),d.subVectors(i,r),h.cross(d),n.setXYZ(f+0,h.x,h.y,h.z),n.setXYZ(f+1,h.x,h.y,h.z),n.setXYZ(f+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){const e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)qt.fromBufferAttribute(e,t),qt.normalize(),e.setXYZ(t,qt.x,qt.y,qt.z)}toNonIndexed(){function e(o,l){const c=o.array,h=o.itemSize,d=o.normalized,f=new c.constructor(l.length*h);let u=0,p=0;for(let v=0,m=l.length;v<m;v++){o.isInterleavedBufferAttribute?u=l[v]*o.data.stride+o.offset:u=l[v]*h;for(let g=0;g<h;g++)f[p++]=c[u++]}return new gn(f,h,d)}if(this.index===null)return Ve("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;const t=new zt,n=this.index.array,i=this.attributes;for(const o in i){const l=i[o],c=e(l,n);t.setAttribute(o,c)}const r=this.morphAttributes;for(const o in r){const l=[],c=r[o];for(let h=0,d=c.length;h<d;h++){const f=c[h],u=e(f,n);l.push(u)}t.morphAttributes[o]=l}t.morphTargetsRelative=this.morphTargetsRelative;const a=this.groups;for(let o=0,l=a.length;o<l;o++){const c=a[o];t.addGroup(c.start,c.count,c.materialIndex)}return t}toJSON(){const e={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){const l=this.parameters;for(const c in l)l[c]!==void 0&&(e[c]=l[c]);return e}e.data={attributes:{}};const t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});const n=this.attributes;for(const l in n){const c=n[l];e.data.attributes[l]=c.toJSON(e.data)}const i={};let r=!1;for(const l in this.morphAttributes){const c=this.morphAttributes[l],h=[];for(let d=0,f=c.length;d<f;d++){const u=c[d];h.push(u.toJSON(e.data))}h.length>0&&(i[l]=h,r=!0)}r&&(e.data.morphAttributes=i,e.data.morphTargetsRelative=this.morphTargetsRelative);const a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));const o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;const t={};this.name=e.name;const n=e.index;n!==null&&this.setIndex(n.clone());const i=e.attributes;for(const c in i){const h=i[c];this.setAttribute(c,h.clone(t))}const r=e.morphAttributes;for(const c in r){const h=[],d=r[c];for(let f=0,u=d.length;f<u;f++)h.push(d[f].clone(t));this.morphAttributes[c]=h}this.morphTargetsRelative=e.morphTargetsRelative;const a=e.groups;for(let c=0,h=a.length;c<h;c++){const d=a[c];this.addGroup(d.start,d.count,d.materialIndex)}const o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());const l=e.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}}class jf{constructor(e,t){this.isInterleavedBuffer=!0,this.array=e,this.stride=t,this.count=e!==void 0?e.length/t:0,this.usage=Tu,this.updateRanges=[],this.version=0,this.uuid=li()}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.array=new e.array.constructor(e.array),this.count=e.count,this.stride=e.stride,this.usage=e.usage,this}copyAt(e,t,n){e*=this.stride,n*=t.stride;for(let i=0,r=this.stride;i<r;i++)this.array[e+i]=t.array[n+i];return this}set(e,t=0){return this.array.set(e,t),this}clone(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});const t=$c(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=this.array.slice(0).buffer);const n=new this.array.constructor(e.arrayBuffers[t]),i=new this.constructor(n,this.stride);return i.setUsage(this.usage),i}onUpload(e){return this.onUploadCallback=e,this}toJSON(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});const t=$c(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=Array.from(new Uint32Array(this.array.slice(0).buffer)));const n={uuid:this.uuid,buffer:t,type:this.array.constructor.name,stride:this.stride};return n.usage=this.usage,n}}function $c(s){return s.buffer._uuid===void 0&&(s.buffer._uuid=li()),s.byteOffset===0&&s.byteLength===s.buffer.byteLength?s.buffer._uuid:s.buffer._uuid+":"+s.byteOffset+":"+s.byteLength}const hn=new C;class ma{constructor(e,t,n,i=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=e,this.itemSize=t,this.offset=n,this.normalized=i,this._normalizationScale=e!==void 0?Ea(e.array):void 0}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(e){this.data.needsUpdate=e}applyMatrix4(e){for(let t=0,n=this.data.count;t<n;t++)hn.fromBufferAttribute(this,t),hn.applyMatrix4(e),this.setXYZ(t,hn.x,hn.y,hn.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)hn.fromBufferAttribute(this,t),hn.applyNormalMatrix(e),this.setXYZ(t,hn.x,hn.y,hn.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)hn.fromBufferAttribute(this,t),hn.transformDirection(e),this.setXYZ(t,hn.x,hn.y,hn.z);return this}getComponent(e,t){let n=this.array[e*this.data.stride+this.offset+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.data.array[e*this.data.stride+this.offset+t]=n,this}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset]=t,this}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+1]=t,this}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+2]=t,this}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+3]=t,this}getX(e){let t=this.data.array[e*this.data.stride+this.offset];return this.normalized&&(t=this._denormalize(t)),t}getY(e){let t=this.data.array[e*this.data.stride+this.offset+1];return this.normalized&&(t=this._denormalize(t)),t}getZ(e){let t=this.data.array[e*this.data.stride+this.offset+2];return this.normalized&&(t=this._denormalize(t)),t}getW(e){let t=this.data.array[e*this.data.stride+this.offset+3];return this.normalized&&(t=this._denormalize(t)),t}setXY(e,t,n){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.data.array[e+0]=t,this.data.array[e+1]=n,this}setXYZ(e,t,n,i){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),i=this._normalize(i)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=i,this}setXYZW(e,t,n,i,r){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),i=this._normalize(i),r=this._normalize(r)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=i,this.data.array[e+3]=r,this}clone(e){if(e===void 0){pa("InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");const t=[];for(let n=0;n<this.count;n++){const i=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[i+r])}return new gn(new this.array.constructor(t),this.itemSize,this.normalized)}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.clone(e)),new ma(e.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(e){if(e===void 0){pa("InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");const t=[];for(let n=0;n<this.count;n++){const i=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[i+r])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:t,normalized:this.normalized}}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.toJSON(e)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}_denormalize(e){const t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):Yl(e,this.data.array)}_normalize(e){const t=this._normalizationScale;return t!==void 0?Math.round(e*t):$l(e,this.data.array)}}const so=new C,ep=new C,tp=new $e;class si{constructor(e=new C(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,i){return this.normal.set(e,t,n),this.constant=i,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){const i=so.subVectors(n,t).cross(ep.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(i,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){const e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){const i=e.delta(so),r=this.normal.dot(i);if(r===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;const a=-(e.start.dot(this.normal)+this.constant)/r;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(i,a)}intersectsLine(e){const t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){const n=t||tp.getNormalMatrix(e),i=this.coplanarPoint(so).applyMatrix4(e),r=this.normal.applyMatrix3(n).normalize();return this.constant=-i.dot(r),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}}let np=0;class Bi extends zi{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:np++}),this.uuid=li(),this.name="",this.type="Material",this.blending=Ys,this.side=Ui,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=du,this.blendDst=fu,this.blendEquation=ls,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Re(0,0,0),this.blendAlpha=0,this.depthFunc=Qs,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=df,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Ba,this.stencilZFail=Ba,this.stencilZPass=Ba,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(const t in e){const n=e[t];if(n===void 0){Ve(`Material: parameter '${t}' has value of undefined.`);continue}const i=this[t];if(i===void 0){Ve(`Material: '${t}' is not a property of THREE.${this.type}.`);continue}i&&i.isColor?i.set(n):i&&i.isVector2&&n&&n.isVector2||i&&i.isEuler&&n&&n.isEuler||i&&i.isVector3&&n&&n.isVector3?i.copy(n):this[t]=n}}toJSON(e){const t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});const n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(r=>r.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function i(r){const a=[];for(const o in r){const l=r[o];delete l.metadata,a.push(l)}return a}if(t){const r=i(e.textures),a=i(e.images);r.length>0&&(n.textures=r),a.length>0&&(n.images=a)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new Re().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(n=>new si().fromJSON(n))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(typeof e.vertexColors=="number"?this.vertexColors=e.vertexColors>0:this.vertexColors=e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let n=e.normalScale;Array.isArray(n)===!1&&(n=[n,n]),this.normalScale=new ne().fromArray(n)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new ne().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;const t=e.clippingPlanes;let n=null;if(t!==null){const i=t.length;n=new Array(i);for(let r=0;r!==i;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}}class Du extends Bi{constructor(e){super(),this.isSpriteMaterial=!0,this.type="SpriteMaterial",this.color=new Re(16777215),this.map=null,this.alphaMap=null,this.rotation=0,this.sizeAttenuation=!0,this.transparent=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.rotation=e.rotation,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}}let ji;const Ps=new C,es=new C,ts=new C,ns=new ne,Ls=new ne,Iu=new dt,Ar=new C,Ds=new C,Rr=new C,Zc=new ne,ro=new ne,Kc=new ne;class ip extends Ht{constructor(e=new Du){if(super(),this.isSprite=!0,this.type="Sprite",ji===void 0){ji=new zt;const t=new Float32Array([-.5,-.5,0,0,0,.5,-.5,0,1,0,.5,.5,0,1,1,-.5,.5,0,0,1]),n=new jf(t,5);ji.setIndex([0,1,2,0,2,3]),ji.setAttribute("position",new ma(n,3,0,!1)),ji.setAttribute("uv",new ma(n,2,3,!1))}this.geometry=ji,this.material=e,this.center=new ne(.5,.5),this.count=1}intersectsFrustum(e){return e.intersectsSprite(this)}raycast(e,t){e.camera===null&&ft('Sprite: "Raycaster.camera" needs to be set in order to raycast against sprites.'),es.setFromMatrixScale(this.matrixWorld),Iu.copy(e.camera.matrixWorld),this.modelViewMatrix.multiplyMatrices(e.camera.matrixWorldInverse,this.matrixWorld),ts.setFromMatrixPosition(this.modelViewMatrix),e.camera.isPerspectiveCamera&&this.material.sizeAttenuation===!1&&es.multiplyScalar(-ts.z);const n=this.material.rotation;let i,r;n!==0&&(r=Math.cos(n),i=Math.sin(n));const a=this.center;Cr(Ar.set(-.5,-.5,0),ts,a,es,i,r),Cr(Ds.set(.5,-.5,0),ts,a,es,i,r),Cr(Rr.set(.5,.5,0),ts,a,es,i,r),Zc.set(0,0),ro.set(1,0),Kc.set(1,1);let o=e.ray.intersectTriangle(Ar,Ds,Rr,!1,Ps);if(o===null&&(Cr(Ds.set(-.5,.5,0),ts,a,es,i,r),ro.set(0,1),o=e.ray.intersectTriangle(Ar,Rr,Ds,!1,Ps),o===null))return;const l=e.ray.origin.distanceTo(Ps);l<e.near||l>e.far||t.push({distance:l,point:Ps.clone(),uv:Rn.getInterpolation(Ps,Ar,Ds,Rr,Zc,ro,Kc,new ne),face:null,object:this})}copy(e,t){return super.copy(e,t),e.center!==void 0&&this.center.copy(e.center),this.material=e.material,this}toJSON(e){const t=super.toJSON(e);return t.object.center=this.center.toArray(),t}}function Cr(s,e,t,n,i,r){ns.subVectors(s,t).addScalar(.5).multiply(n),i!==void 0?(Ls.x=r*ns.x-i*ns.y,Ls.y=i*ns.x+r*ns.y):Ls.copy(ns),s.copy(e),s.x+=Ls.x,s.y+=Ls.y,s.applyMatrix4(Iu)}const ti=new C,ao=new C,Pr=new C,Lr=new C;class Ql{constructor(e=new C,t=new C(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,ti)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);const n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){const t=ti.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(ti.copy(this.origin).addScaledVector(this.direction,t),ti.distanceToSquared(e))}distanceSqToSegment(e,t,n,i){ao.copy(e).add(t).multiplyScalar(.5),Pr.copy(t).sub(e).normalize(),Lr.copy(this.origin).sub(ao);const r=e.distanceTo(t)*.5,a=-this.direction.dot(Pr),o=Lr.dot(this.direction),l=-Lr.dot(Pr),c=Lr.lengthSq(),h=Math.abs(1-a*a);let d,f,u,p;if(h>0)if(d=a*l-o,f=a*o-l,p=r*h,d>=0)if(f>=-p)if(f<=p){const v=1/h;d*=v,f*=v,u=d*(d+a*f+2*o)+f*(a*d+f+2*l)+c}else f=r,d=Math.max(0,-(a*f+o)),u=-d*d+f*(f+2*l)+c;else f=-r,d=Math.max(0,-(a*f+o)),u=-d*d+f*(f+2*l)+c;else f<=-p?(d=Math.max(0,-(-a*r+o)),f=d>0?-r:Math.min(Math.max(-r,-l),r),u=-d*d+f*(f+2*l)+c):f<=p?(d=0,f=Math.min(Math.max(-r,-l),r),u=f*(f+2*l)+c):(d=Math.max(0,-(a*r+o)),f=d>0?r:Math.min(Math.max(-r,-l),r),u=-d*d+f*(f+2*l)+c);else f=a>0?-r:r,d=Math.max(0,-(a*f+o)),u=-d*d+f*(f+2*l)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,d),i&&i.copy(ao).addScaledVector(Pr,f),u}intersectSphere(e,t){if(e.radius<0)return null;ti.subVectors(e.center,this.origin);const n=ti.dot(this.direction),i=ti.dot(ti)-n*n,r=e.radius*e.radius;if(i>r)return null;const a=Math.sqrt(r-i),o=n-a,l=n+a;return l<0?null:o<0?this.at(l,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){const t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;const n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){const n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){const t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,i,r,a,o,l;const c=1/this.direction.x,h=1/this.direction.y,d=1/this.direction.z,f=this.origin;return c>=0?(n=(e.min.x-f.x)*c,i=(e.max.x-f.x)*c):(n=(e.max.x-f.x)*c,i=(e.min.x-f.x)*c),h>=0?(r=(e.min.y-f.y)*h,a=(e.max.y-f.y)*h):(r=(e.max.y-f.y)*h,a=(e.min.y-f.y)*h),n>a||r>i||((r>n||isNaN(n))&&(n=r),(a<i||isNaN(i))&&(i=a),d>=0?(o=(e.min.z-f.z)*d,l=(e.max.z-f.z)*d):(o=(e.max.z-f.z)*d,l=(e.min.z-f.z)*d),n>l||o>i)||((o>n||n!==n)&&(n=o),(l<i||i!==i)&&(i=l),i<0)?null:this.at(n>=0?n:i,t)}intersectsBox(e){return this.intersectBox(e,ti)!==null}intersectTriangle(e,t,n,i,r){const a=this.origin,o=this.direction,l=o.x,c=o.y,h=o.z,d=e.x-a.x,f=e.y-a.y,u=e.z-a.z,p=t.x-a.x,v=t.y-a.y,m=t.z-a.z,g=n.x-a.x,_=n.y-a.y,w=n.z-a.z,y=Math.abs(l),E=Math.abs(c),T=Math.abs(h);let x,b,D,R,I,U,H,L,B,q,G,ie;if(y>=E&&y>=T?(D=l,U=d,B=p,ie=g,l>=0?(x=c,b=h,R=f,I=u,H=v,L=m,q=_,G=w):(x=h,b=c,R=u,I=f,H=m,L=v,q=w,G=_)):E>=T?(D=c,U=f,B=v,ie=_,c>=0?(x=h,b=l,R=u,I=d,H=m,L=p,q=w,G=g):(x=l,b=h,R=d,I=u,H=p,L=m,q=g,G=w)):(D=h,U=u,B=m,ie=w,h>=0?(x=l,b=c,R=d,I=f,H=p,L=v,q=g,G=_):(x=c,b=l,R=f,I=d,H=v,L=p,q=_,G=g)),D===0)return null;const X=x/D,j=b/D,te=1/D,Ee=R-X*U,Be=I-j*U,$=H-X*B,_e=L-j*B,Ae=q-X*ie,Ue=G-j*ie,Se=Ae*_e-Ue*$,Fe=Ee*Ue-Be*Ae,Pt=$*Be-_e*Ee;if(i){if(Se<0||Fe<0||Pt<0)return null}else if((Se<0||Fe<0||Pt<0)&&(Se>0||Fe>0||Pt>0))return null;const He=Se+Fe+Pt;if(He===0)return null;const nt=te*(Se*U+Fe*B+Pt*ie);return(He>0?nt<0:nt>0)?null:this.at(nt/He,r)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class Aa extends Bi{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Re(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new $n,this.combine=pu,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}}const Jc=new dt,Li=new Ql,Dr=new Ss,Qc=new C,Ir=new C,Nr=new C,kr=new C,oo=new C,Ur=new C,jc=new C,Fr=new C;class ut extends Ht{constructor(e=new zt,t=new Aa){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){const t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){const i=t[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=i.length;r<a;r++){const o=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}getVertexPosition(e,t){const n=this.geometry,i=n.attributes.position,r=n.morphAttributes.position,a=n.morphTargetsRelative;t.fromBufferAttribute(i,e);const o=this.morphTargetInfluences;if(r&&o){Ur.set(0,0,0);for(let l=0,c=r.length;l<c;l++){const h=o[l],d=r[l];h!==0&&(oo.fromBufferAttribute(d,e),a?Ur.addScaledVector(oo,h):Ur.addScaledVector(oo.sub(t),h))}t.add(Ur)}return t}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){const n=this.geometry,i=this.material,r=this.matrixWorld;i!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),Dr.copy(n.boundingSphere),Dr.applyMatrix4(r),Li.copy(e.ray).recast(e.near),!(Dr.containsPoint(Li.origin)===!1&&(Li.intersectSphere(Dr,Qc)===null||Li.origin.distanceToSquared(Qc)>(e.far-e.near)**2))&&(Jc.copy(r).invert(),Li.copy(e.ray).applyMatrix4(Jc),!(n.boundingBox!==null&&Li.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(e,t,Li)))}_computeIntersections(e,t,n){let i;const r=this.geometry,a=this.material,o=r.index,l=r.attributes.position,c=r.attributes.uv,h=r.attributes.uv1,d=r.attributes.normal,f=r.groups,u=r.drawRange;if(o!==null)if(Array.isArray(a))for(let p=0,v=f.length;p<v;p++){const m=f[p],g=a[m.materialIndex],_=Math.max(m.start,u.start),w=Math.min(o.count,Math.min(m.start+m.count,u.start+u.count));for(let y=_,E=w;y<E;y+=3){const T=o.getX(y),x=o.getX(y+1),b=o.getX(y+2);i=Or(this,g,e,n,c,h,d,T,x,b),i&&(i.faceIndex=Math.floor(y/3),i.face.materialIndex=m.materialIndex,t.push(i))}}else{const p=Math.max(0,u.start),v=Math.min(o.count,u.start+u.count);for(let m=p,g=v;m<g;m+=3){const _=o.getX(m),w=o.getX(m+1),y=o.getX(m+2);i=Or(this,a,e,n,c,h,d,_,w,y),i&&(i.faceIndex=Math.floor(m/3),t.push(i))}}else if(l!==void 0)if(Array.isArray(a))for(let p=0,v=f.length;p<v;p++){const m=f[p],g=a[m.materialIndex],_=Math.max(m.start,u.start),w=Math.min(l.count,Math.min(m.start+m.count,u.start+u.count));for(let y=_,E=w;y<E;y+=3){const T=y,x=y+1,b=y+2;i=Or(this,g,e,n,c,h,d,T,x,b),i&&(i.faceIndex=Math.floor(y/3),i.face.materialIndex=m.materialIndex,t.push(i))}}else{const p=Math.max(0,u.start),v=Math.min(l.count,u.start+u.count);for(let m=p,g=v;m<g;m+=3){const _=m,w=m+1,y=m+2;i=Or(this,a,e,n,c,h,d,_,w,y),i&&(i.faceIndex=Math.floor(m/3),t.push(i))}}}}function sp(s,e,t,n,i,r,a,o){let l;if(e.side===dn?l=n.intersectTriangle(a,r,i,!0,o):l=n.intersectTriangle(i,r,a,e.side===Ui,o),l===null)return null;Fr.copy(o),Fr.applyMatrix4(s.matrixWorld);const c=t.ray.origin.distanceTo(Fr);return c<t.near||c>t.far?null:{distance:c,point:Fr.clone(),object:s}}function Or(s,e,t,n,i,r,a,o,l,c){s.getVertexPosition(o,Ir),s.getVertexPosition(l,Nr),s.getVertexPosition(c,kr);const h=sp(s,e,t,n,Ir,Nr,kr,jc);if(h){const d=new C;Rn.getBarycoord(jc,Ir,Nr,kr,d),i&&(h.uv=Rn.getInterpolatedAttribute(i,o,l,c,d,new ne)),r&&(h.uv1=Rn.getInterpolatedAttribute(r,o,l,c,d,new ne)),a&&(h.normal=Rn.getInterpolatedAttribute(a,o,l,c,d,new C),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));const f={a:o,b:l,c,normal:new C,materialIndex:0};Rn.getNormal(Ir,Nr,kr,f.normal),h.face=f,h.barycoord=d}return h}class dr extends ln{constructor(e=null,t=1,n=1,i,r,a,o,l,c=Qt,h=Qt,d,f){super(null,a,o,l,c,h,i,r,d,f),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class eh extends gn{constructor(e,t,n,i=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=i}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){const e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}}const is=new dt,th=new dt,zr=[],nh=new wi,rp=new dt,Is=new ut,Ns=new Ss;class ga extends ut{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new eh(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let i=0;i<n;i++)this.setMatrixAt(i,rp)}computeBoundingBox(){const e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new wi),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,is),nh.copy(e.boundingBox).applyMatrix4(is),this.boundingBox.union(nh)}computeBoundingSphere(){const e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new Ss),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,is),Ns.copy(e.boundingSphere).applyMatrix4(is),this.boundingSphere.union(Ns)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),this.morphTexture=e.morphTexture!==null?e.morphTexture.clone():null,this.instanceColor=e.instanceColor!==null?e.instanceColor.clone():null,this.count=e.count,this.boundingBox=e.boundingBox!==null?e.boundingBox.clone():null,this.boundingSphere=e.boundingSphere!==null?e.boundingSphere.clone():null,this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){const n=t.morphTargetInfluences,i=this.morphTexture.source.data.data,r=n.length+1,a=e*r+1;for(let o=0;o<n.length;o++)n[o]=i[a+o]}raycast(e,t){const n=this.matrixWorld,i=this.count;if(Is.geometry=this.geometry,Is.material=this.material,Is.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Ns.copy(this.boundingSphere),Ns.applyMatrix4(n),e.ray.intersectsSphere(Ns)!==!1))for(let r=0;r<i;r++){this.getMatrixAt(r,is),th.multiplyMatrices(n,is),Is.matrixWorld=th,Is.raycast(e,zr);for(let a=0,o=zr.length;a<o;a++){const l=zr[a];l.instanceId=r,l.object=this,t.push(l)}zr.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new eh(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,e*16),this}setMorphAt(e,t){const n=t.morphTargetInfluences,i=n.length+1;this.morphTexture===null&&(this.morphTexture=new dr(new Float32Array(i*this.count),i,this.count,Gl,kn));const r=this.morphTexture.source.data.data;let a=0;for(let c=0;c<n.length;c++)a+=n[c];const o=this.geometry.morphTargetsRelative?1:1-a,l=i*e;return r[l]=o,r.set(n,l+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}}const Di=new Ss,ap=new ne(.5,.5),Br=new C;class sr{constructor(e=new si,t=new si,n=new si,i=new si,r=new si,a=new si){this.planes=[e,t,n,i,r,a]}set(e,t,n,i,r,a){const o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(i),o[4].copy(r),o[5].copy(a),this}copy(e){const t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=Un,n=!1){const i=this.planes,r=e.elements,a=r[0],o=r[1],l=r[2],c=r[3],h=r[4],d=r[5],f=r[6],u=r[7],p=r[8],v=r[9],m=r[10],g=r[11],_=r[12],w=r[13],y=r[14],E=r[15];if(i[0].setComponents(c-a,u-h,g-p,E-_).normalize(),i[1].setComponents(c+a,u+h,g+p,E+_).normalize(),i[2].setComponents(c+o,u+d,g+v,E+w).normalize(),i[3].setComponents(c-o,u-d,g-v,E-w).normalize(),n)i[4].setComponents(l,f,m,y).normalize(),i[5].setComponents(c-l,u-f,g-m,E-y).normalize();else if(i[4].setComponents(c-l,u-f,g-m,E-y).normalize(),t===Un)i[5].setComponents(c+l,u+f,g+m,E+y).normalize();else if(t===nr)i[5].setComponents(l,f,m,y).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),Di.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{const t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),Di.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(Di)}intersectsSprite(e){Di.center.set(0,0,0);const t=ap.distanceTo(e.center);return Di.radius=.7071067811865476+t,Di.applyMatrix4(e.matrixWorld),this.intersectsSphere(Di)}intersectsSphere(e){const t=this.planes,n=e.center,i=-e.radius;for(let r=0;r<6;r++)if(t[r].distanceToPoint(n)<i)return!1;return!0}intersectsBox(e){const t=this.planes;for(let n=0;n<6;n++){const i=t[n];if(Br.x=i.normal.x>0?e.max.x:e.min.x,Br.y=i.normal.y>0?e.max.y:e.min.y,Br.z=i.normal.z>0?e.max.z:e.min.z,i.distanceToPoint(Br)<0)return!1}return!0}containsPoint(e){const t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}const ih=new dt;class jl{constructor(){this.coordinateSystem=Un,this._frustums=[],this._count=0}setFromArrayCamera(e){const t=e.cameras,n=this._frustums;for(let i=0;i<t.length;i++){const r=t[i];ih.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[i]===void 0&&(n[i]=new sr),n[i].setFromProjectionMatrix(ih,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){const t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){const t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){const t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){const t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){const t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;const t=this._frustums,n=e._frustums;for(let i=0;i<e._count;i++)t[i]===void 0&&(t[i]=new sr),t[i].copy(n[i]);return this._count=e._count,this}clone(){return new jl().copy(this)}}class Nu extends Bi{constructor(e){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new Re(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.size=e.size,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}}const sh=new dt,pl=new Ql,Hr=new Ss,Gr=new C;class op extends Ht{constructor(e=new zt,t=new Nu){super(),this.isPoints=!0,this.type="Points",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){const n=this.geometry,i=this.matrixWorld,r=e.params.Points.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),Hr.copy(n.boundingSphere),Hr.applyMatrix4(i),Hr.radius+=r,e.ray.intersectsSphere(Hr)===!1)return;sh.copy(i).invert(),pl.copy(e.ray).applyMatrix4(sh);const o=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=o*o,c=n.index,d=n.attributes.position;if(c!==null){const f=Math.max(0,a.start),u=Math.min(c.count,a.start+a.count);for(let p=f,v=u;p<v;p++){const m=c.getX(p);Gr.fromBufferAttribute(d,m),rh(Gr,m,l,i,e,t,this)}}else{const f=Math.max(0,a.start),u=Math.min(d.count,a.start+a.count);for(let p=f,v=u;p<v;p++)Gr.fromBufferAttribute(d,p),rh(Gr,p,l,i,e,t,this)}}updateMorphTargets(){const t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){const i=t[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=i.length;r<a;r++){const o=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}}function rh(s,e,t,n,i,r,a){const o=pl.distanceSqToPoint(s);if(o<t){const l=new C;pl.closestPointToPoint(s,l),l.applyMatrix4(n);const c=i.ray.origin.distanceTo(l);if(c<i.near||c>i.far)return;r.push({distance:c,distanceToRay:Math.sqrt(o),point:l,index:e,face:null,faceIndex:null,barycoord:null,object:a})}}class ku extends ln{constructor(e=[],t=fs,n,i,r,a,o,l,c,h){super(e,t,n,i,r,a,o,l,c,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}}class lp extends ln{constructor(e,t,n,i,r,a,o,l,c){super(e,t,n,i,r,a,o,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}}class ms extends ln{constructor(e,t,n=Yn,i,r,a,o=Qt,l=Qt,c,h=Si,d=1){if(h!==Si&&h!==_i)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");const f={width:e,height:t,depth:d};super(f,i,r,a,o,l,h,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new Zl(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){const t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}}class Uu extends ms{constructor(e,t=Yn,n=fs,i,r,a=Qt,o=Qt,l,c=Si){const h={width:e,height:e,depth:1},d=[h,h,h,h,h,h];super(e,e,t,n,i,r,a,o,l,c),this.image=d,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}}class Fu extends ln{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}}class oe extends zt{constructor(e=1,t=1,n=1,i=1,r=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:n,widthSegments:i,heightSegments:r,depthSegments:a};const o=this;i=Math.floor(i),r=Math.floor(r),a=Math.floor(a);const l=[],c=[],h=[],d=[];let f=0,u=0;p("z","y","x",-1,-1,n,t,e,a,r,0),p("z","y","x",1,-1,n,t,-e,a,r,1),p("x","z","y",1,1,e,n,t,i,a,2),p("x","z","y",1,-1,e,n,-t,i,a,3),p("x","y","z",1,-1,e,t,n,i,r,4),p("x","y","z",-1,-1,e,t,-n,i,r,5),this.setIndex(l),this.setAttribute("position",new vt(c,3)),this.setAttribute("normal",new vt(h,3)),this.setAttribute("uv",new vt(d,2));function p(v,m,g,_,w,y,E,T,x,b,D){const R=y/x,I=E/b,U=y/2,H=E/2,L=T/2,B=x+1,q=b+1;let G=0,ie=0;const X=new C;for(let j=0;j<q;j++){const te=j*I-H;for(let Ee=0;Ee<B;Ee++){const Be=Ee*R-U;X[v]=Be*_,X[m]=te*w,X[g]=L,c.push(X.x,X.y,X.z),X[v]=0,X[m]=0,X[g]=T>0?1:-1,h.push(X.x,X.y,X.z),d.push(Ee/x),d.push(1-j/b),G+=1}}for(let j=0;j<b;j++)for(let te=0;te<x;te++){const Ee=f+te+B*j,Be=f+te+B*(j+1),$=f+(te+1)+B*(j+1),_e=f+(te+1)+B*j;l.push(Ee,Be,_e),l.push(Be,$,_e),ie+=6}o.addGroup(u,ie,D),u+=ie,f+=G}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new oe(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}}class ec extends zt{constructor(e=1,t=32,n=0,i=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:e,segments:t,thetaStart:n,thetaLength:i},t=Math.max(3,t);const r=[],a=[],o=[],l=[],c=new C,h=new ne;a.push(0,0,0),o.push(0,0,1),l.push(.5,.5);for(let d=0,f=3;d<=t;d++,f+=3){const u=n+d/t*i;c.x=e*Math.cos(u),c.y=e*Math.sin(u),a.push(c.x,c.y,c.z),o.push(0,0,1),h.x=(a[f]/e+1)/2,h.y=(a[f+1]/e+1)/2,l.push(h.x,h.y)}for(let d=1;d<=t;d++)r.push(d,d+1,0);this.setIndex(r),this.setAttribute("position",new vt(a,3)),this.setAttribute("normal",new vt(o,3)),this.setAttribute("uv",new vt(l,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new ec(e.radius,e.segments,e.thetaStart,e.thetaLength)}}class Ye extends zt{constructor(e=1,t=1,n=1,i=32,r=1,a=!1,o=0,l=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:i,heightSegments:r,openEnded:a,thetaStart:o,thetaLength:l};const c=this;i=Math.floor(i),r=Math.floor(r);const h=[],d=[],f=[],u=[];let p=0;const v=[],m=n/2;let g=0;_(),a===!1&&(e>0&&w(!0),t>0&&w(!1)),this.setIndex(h),this.setAttribute("position",new vt(d,3)),this.setAttribute("normal",new vt(f,3)),this.setAttribute("uv",new vt(u,2));function _(){const y=new C,E=new C;let T=0;const x=(t-e)/n;for(let b=0;b<=r;b++){const D=[],R=b/r,I=R*(t-e)+e;for(let U=0;U<=i;U++){const H=U/i,L=H*l+o,B=Math.sin(L),q=Math.cos(L);E.x=I*B,E.y=-R*n+m,E.z=I*q,d.push(E.x,E.y,E.z),y.set(B,x,q).normalize(),f.push(y.x,y.y,y.z),u.push(H,1-R),D.push(p++)}v.push(D)}for(let b=0;b<i;b++)for(let D=0;D<r;D++){const R=v[D][b],I=v[D+1][b],U=v[D+1][b+1],H=v[D][b+1];(e>0||D!==0)&&(h.push(R,I,H),T+=3),(t>0||D!==r-1)&&(h.push(I,U,H),T+=3)}c.addGroup(g,T,0),g+=T}function w(y){const E=p,T=new ne,x=new C;let b=0;const D=y===!0?e:t,R=y===!0?1:-1;for(let U=1;U<=i;U++)d.push(0,m*R,0),f.push(0,R,0),u.push(.5,.5),p++;const I=p;for(let U=0;U<=i;U++){const L=U/i*l+o,B=Math.cos(L),q=Math.sin(L);x.x=D*q,x.y=m*R,x.z=D*B,d.push(x.x,x.y,x.z),f.push(0,R,0),T.x=B*.5+.5,T.y=q*.5*R+.5,u.push(T.x,T.y),p++}for(let U=0;U<i;U++){const H=E+U,L=I+U;y===!0?h.push(L,L+1,H):h.push(L+1,L,H),b+=3}c.addGroup(g,b,y===!0?1:2),g+=b}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Ye(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}}class rn extends Ye{constructor(e=1,t=1,n=32,i=1,r=!1,a=0,o=Math.PI*2){super(0,e,t,n,i,r,a,o),this.type="ConeGeometry",this.parameters={radius:e,height:t,radialSegments:n,heightSegments:i,openEnded:r,thetaStart:a,thetaLength:o}}static fromJSON(e){return new rn(e.radius,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}}class fr extends zt{constructor(e=[],t=[],n=1,i=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:e,indices:t,radius:n,detail:i};const r=[],a=[];o(i),c(n),h(),this.setAttribute("position",new vt(r,3)),this.setAttribute("normal",new vt(r.slice(),3)),this.setAttribute("uv",new vt(a,2)),i===0?this.computeVertexNormals():this.normalizeNormals();function o(_){const w=new C,y=new C,E=new C;for(let T=0;T<t.length;T+=3)u(t[T+0],w),u(t[T+1],y),u(t[T+2],E),l(w,y,E,_)}function l(_,w,y,E){const T=E+1,x=[];for(let b=0;b<=T;b++){x[b]=[];const D=_.clone().lerp(y,b/T),R=w.clone().lerp(y,b/T),I=T-b;for(let U=0;U<=I;U++)U===0&&b===T?x[b][U]=D:x[b][U]=D.clone().lerp(R,U/I)}for(let b=0;b<T;b++)for(let D=0;D<2*(T-b)-1;D++){const R=Math.floor(D/2);D%2===0?(f(x[b][R+1]),f(x[b+1][R]),f(x[b][R])):(f(x[b][R+1]),f(x[b+1][R+1]),f(x[b+1][R]))}}function c(_){const w=new C;for(let y=0;y<r.length;y+=3)w.x=r[y+0],w.y=r[y+1],w.z=r[y+2],w.normalize().multiplyScalar(_),r[y+0]=w.x,r[y+1]=w.y,r[y+2]=w.z}function h(){const _=new C;for(let w=0;w<r.length;w+=3){_.x=r[w+0],_.y=r[w+1],_.z=r[w+2];const y=m(_)/2/Math.PI+.5,E=g(_)/Math.PI+.5;a.push(y,1-E)}p(),d()}function d(){for(let _=0;_<a.length;_+=6){const w=a[_+0],y=a[_+2],E=a[_+4],T=Math.max(w,y,E),x=Math.min(w,y,E);T>.9&&x<.1&&(w<.2&&(a[_+0]+=1),y<.2&&(a[_+2]+=1),E<.2&&(a[_+4]+=1))}}function f(_){r.push(_.x,_.y,_.z)}function u(_,w){const y=_*3;w.x=e[y+0],w.y=e[y+1],w.z=e[y+2]}function p(){const _=new C,w=new C,y=new C,E=new C,T=new ne,x=new ne,b=new ne;for(let D=0,R=0;D<r.length;D+=9,R+=6){_.set(r[D+0],r[D+1],r[D+2]),w.set(r[D+3],r[D+4],r[D+5]),y.set(r[D+6],r[D+7],r[D+8]),T.set(a[R+0],a[R+1]),x.set(a[R+2],a[R+3]),b.set(a[R+4],a[R+5]),E.copy(_).add(w).add(y).divideScalar(3);const I=m(E);v(T,R+0,_,I),v(x,R+2,w,I),v(b,R+4,y,I)}}function v(_,w,y,E){E<0&&_.x===1&&(a[w]=_.x-1),y.x===0&&y.z===0&&(a[w]=E/2/Math.PI+.5)}function m(_){return Math.atan2(_.z,-_.x)}function g(_){return Math.atan2(-_.y,Math.sqrt(_.x*_.x+_.z*_.z))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new fr(e.vertices,e.indices,e.radius,e.detail)}}class gs extends fr{constructor(e=1,t=0){const n=(1+Math.sqrt(5))/2,i=1/n,r=[-1,-1,-1,-1,-1,1,-1,1,-1,-1,1,1,1,-1,-1,1,-1,1,1,1,-1,1,1,1,0,-i,-n,0,-i,n,0,i,-n,0,i,n,-i,-n,0,-i,n,0,i,-n,0,i,n,0,-n,0,-i,n,0,-i,-n,0,i,n,0,i],a=[3,11,7,3,7,15,3,15,13,7,19,17,7,17,6,7,6,15,17,4,8,17,8,10,17,10,6,8,0,16,8,16,2,8,2,10,0,12,1,0,1,18,0,18,16,6,10,2,6,2,13,6,13,15,2,16,18,2,18,3,2,3,13,18,1,9,18,9,11,18,11,3,4,14,12,4,12,0,4,0,8,11,9,5,11,5,19,11,19,7,19,5,14,19,14,4,19,4,17,1,12,14,1,14,5,1,5,9];super(r,a,e,t),this.type="DodecahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new gs(e.radius,e.detail)}}class Zn{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){Ve("Curve: .getPoint() not implemented.")}getPointAt(e,t){const n=this.getUtoTmapping(e);return this.getPoint(n,t)}getPoints(e=5){const t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return t}getSpacedPoints(e=5){const t=[];for(let n=0;n<=e;n++)t.push(this.getPointAt(n/e));return t}getLength(){const e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;const t=[];let n,i=this.getPoint(0),r=0;t.push(0);for(let a=1;a<=e;a++)n=this.getPoint(a/e),r+=n.distanceTo(i),t.push(r),i=n;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){const n=this.getLengths();let i=0;const r=n.length;let a;t?a=t:a=e*n[r-1];let o=0,l=r-1,c;for(;o<=l;)if(i=Math.floor(o+(l-o)/2),c=n[i]-a,c<0)o=i+1;else if(c>0)l=i-1;else{l=i;break}if(i=l,n[i]===a)return i/(r-1);const h=n[i],f=n[i+1]-h,u=(a-h)/f;return(i+u)/(r-1)}getTangent(e,t){let i=e-1e-4,r=e+1e-4;i<0&&(i=0),r>1&&(r=1);const a=this.getPoint(i),o=this.getPoint(r),l=t||(a.isVector2?new ne:new C);return l.copy(o).sub(a).normalize(),l}getTangentAt(e,t){const n=this.getUtoTmapping(e);return this.getTangent(n,t)}computeFrenetFrames(e,t=!1){const n=new C,i=[],r=[],a=[],o=new C,l=new dt;for(let u=0;u<=e;u++){const p=u/e;i[u]=this.getTangentAt(p,new C)}r[0]=new C,a[0]=new C;let c=Number.MAX_VALUE;const h=Math.abs(i[0].x),d=Math.abs(i[0].y),f=Math.abs(i[0].z);h<=c&&(c=h,n.set(1,0,0)),d<=c&&(c=d,n.set(0,1,0)),f<=c&&n.set(0,0,1),o.crossVectors(i[0],n).normalize(),r[0].crossVectors(i[0],o),a[0].crossVectors(i[0],r[0]);for(let u=1;u<=e;u++){if(r[u]=r[u-1].clone(),a[u]=a[u-1].clone(),o.crossVectors(i[u-1],i[u]),o.length()>Number.EPSILON){o.normalize();const p=Math.acos(st(i[u-1].dot(i[u]),-1,1));r[u].applyMatrix4(l.makeRotationAxis(o,p))}a[u].crossVectors(i[u],r[u])}if(t===!0){let u=Math.acos(st(r[0].dot(r[e]),-1,1));u/=e,i[0].dot(o.crossVectors(r[0],r[e]))>0&&(u=-u);for(let p=1;p<=e;p++)r[p].applyMatrix4(l.makeRotationAxis(i[p],u*p)),a[p].crossVectors(i[p],r[p])}return{tangents:i,normals:r,binormals:a}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){const e={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}}class tc extends Zn{constructor(e=0,t=0,n=1,i=1,r=0,a=Math.PI*2,o=!1,l=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=e,this.aY=t,this.xRadius=n,this.yRadius=i,this.aStartAngle=r,this.aEndAngle=a,this.aClockwise=o,this.aRotation=l}getPoint(e,t=new ne){const n=t,i=Math.PI*2;let r=this.aEndAngle-this.aStartAngle;const a=Math.abs(r)<Number.EPSILON;for(;r<0;)r+=i;for(;r>i;)r-=i;r<Number.EPSILON&&(a?r=0:r=i),this.aClockwise===!0&&!a&&(r===i?r=-i:r=r-i);const o=this.aStartAngle+e*r;let l=this.aX+this.xRadius*Math.cos(o),c=this.aY+this.yRadius*Math.sin(o);if(this.aRotation!==0){const h=Math.cos(this.aRotation),d=Math.sin(this.aRotation),f=l-this.aX,u=c-this.aY;l=f*h-u*d+this.aX,c=f*d+u*h+this.aY}return n.set(l,c)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){const e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}}class cp extends tc{constructor(e,t,n,i,r,a){super(e,t,n,n,i,r,a),this.isArcCurve=!0,this.type="ArcCurve"}}function nc(){let s=0,e=0,t=0,n=0;function i(r,a,o,l){s=r,e=o,t=-3*r+3*a-2*o-l,n=2*r-2*a+o+l}return{initCatmullRom:function(r,a,o,l,c){i(a,o,c*(o-r),c*(l-a))},initNonuniformCatmullRom:function(r,a,o,l,c,h,d){let f=(a-r)/c-(o-r)/(c+h)+(o-a)/h,u=(o-a)/h-(l-a)/(h+d)+(l-o)/d;f*=h,u*=h,i(a,o,f,u)},calc:function(r){const a=r*r,o=a*r;return s+e*r+t*a+n*o}}}const ah=new C,oh=new C,lo=new nc,co=new nc,ho=new nc;class hp extends Zn{constructor(e=[],t=!1,n="centripetal",i=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=e,this.closed=t,this.curveType=n,this.tension=i}getPoint(e,t=new C){const n=t,i=this.points,r=i.length,a=(r-(this.closed?0:1))*e;let o=Math.floor(a),l=a-o;this.closed?o+=o>0?0:(Math.floor(Math.abs(o)/r)+1)*r:l===0&&o===r-1&&(o=r-2,l=1);let c,h;this.closed||o>0?c=i[(o-1)%r]:(oh.subVectors(i[0],i[1]).add(i[0]),c=oh);const d=i[o%r],f=i[(o+1)%r];if(this.closed||o+2<r?h=i[(o+2)%r]:(ah.subVectors(i[r-1],i[r-2]).add(i[r-1]),h=ah),this.curveType==="centripetal"||this.curveType==="chordal"){const u=this.curveType==="chordal"?.5:.25;let p=Math.pow(c.distanceToSquared(d),u),v=Math.pow(d.distanceToSquared(f),u),m=Math.pow(f.distanceToSquared(h),u);v<1e-4&&(v=1),p<1e-4&&(p=v),m<1e-4&&(m=v),lo.initNonuniformCatmullRom(c.x,d.x,f.x,h.x,p,v,m),co.initNonuniformCatmullRom(c.y,d.y,f.y,h.y,p,v,m),ho.initNonuniformCatmullRom(c.z,d.z,f.z,h.z,p,v,m)}else this.curveType==="catmullrom"&&(lo.initCatmullRom(c.x,d.x,f.x,h.x,this.tension),co.initCatmullRom(c.y,d.y,f.y,h.y,this.tension),ho.initCatmullRom(c.z,d.z,f.z,h.z,this.tension));return n.set(lo.calc(l),co.calc(l),ho.calc(l)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){const i=e.points[t];this.points.push(i.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){const e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){const i=this.points[t];e.points.push(i.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){const i=e.points[t];this.points.push(new C().fromArray(i))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}}function lh(s,e,t,n,i){const r=(n-e)*.5,a=(i-t)*.5,o=s*s,l=s*o;return(2*t-2*n+r+a)*l+(-3*t+3*n-2*r-a)*o+r*s+t}function up(s,e){const t=1-s;return t*t*e}function dp(s,e){return 2*(1-s)*s*e}function fp(s,e){return s*s*e}function Ks(s,e,t,n){return up(s,e)+dp(s,t)+fp(s,n)}function pp(s,e){const t=1-s;return t*t*t*e}function mp(s,e){const t=1-s;return 3*t*t*s*e}function gp(s,e){return 3*(1-s)*s*s*e}function xp(s,e){return s*s*s*e}function Js(s,e,t,n,i){return pp(s,e)+mp(s,t)+gp(s,n)+xp(s,i)}class Ou extends Zn{constructor(e=new ne,t=new ne,n=new ne,i=new ne){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=e,this.v1=t,this.v2=n,this.v3=i}getPoint(e,t=new ne){const n=t,i=this.v0,r=this.v1,a=this.v2,o=this.v3;return n.set(Js(e,i.x,r.x,a.x,o.x),Js(e,i.y,r.y,a.y,o.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){const e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}}class vp extends Zn{constructor(e=new C,t=new C,n=new C,i=new C){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=e,this.v1=t,this.v2=n,this.v3=i}getPoint(e,t=new C){const n=t,i=this.v0,r=this.v1,a=this.v2,o=this.v3;return n.set(Js(e,i.x,r.x,a.x,o.x),Js(e,i.y,r.y,a.y,o.y),Js(e,i.z,r.z,a.z,o.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){const e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}}class zu extends Zn{constructor(e=new ne,t=new ne){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=e,this.v2=t}getPoint(e,t=new ne){const n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new ne){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){const e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}}class _p extends Zn{constructor(e=new C,t=new C){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=e,this.v2=t}getPoint(e,t=new C){const n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new C){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){const e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}}class Bu extends Zn{constructor(e=new ne,t=new ne,n=new ne){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new ne){const n=t,i=this.v0,r=this.v1,a=this.v2;return n.set(Ks(e,i.x,r.x,a.x),Ks(e,i.y,r.y,a.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){const e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}}class Mp extends Zn{constructor(e=new C,t=new C,n=new C){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new C){const n=t,i=this.v0,r=this.v1,a=this.v2;return n.set(Ks(e,i.x,r.x,a.x),Ks(e,i.y,r.y,a.y),Ks(e,i.z,r.z,a.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){const e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}}class Hu extends Zn{constructor(e=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=e}getPoint(e,t=new ne){const n=t,i=this.points,r=(i.length-1)*e,a=Math.floor(r),o=r-a,l=i[a===0?a:a-1],c=i[a],h=i[a>i.length-2?i.length-1:a+1],d=i[a>i.length-3?i.length-1:a+2];return n.set(lh(o,l.x,c.x,h.x,d.x),lh(o,l.y,c.y,h.y,d.y)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){const i=e.points[t];this.points.push(i.clone())}return this}toJSON(){const e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){const i=this.points[t];e.points.push(i.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){const i=e.points[t];this.points.push(new ne().fromArray(i))}return this}}var ml=Object.freeze({__proto__:null,ArcCurve:cp,CatmullRomCurve3:hp,CubicBezierCurve:Ou,CubicBezierCurve3:vp,EllipseCurve:tc,LineCurve:zu,LineCurve3:_p,QuadraticBezierCurve:Bu,QuadraticBezierCurve3:Mp,SplineCurve:Hu});class yp extends Zn{constructor(){super(),this.type="CurvePath",this.curves=[],this.autoClose=!1,this.cacheLengths=null}add(e){this.curves.push(e)}closePath(){const e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){const n=e.isVector2===!0?"LineCurve":"LineCurve3";this.curves.push(new ml[n](t,e))}return this}getPoint(e,t){const n=e*this.getLength(),i=this.getCurveLengths();let r=0;for(;r<i.length;){if(i[r]>=n){const a=i[r]-n,o=this.curves[r],l=o.getLength(),c=l===0?0:1-a/l;return o.getPointAt(c,t)}r++}return null}getLength(){const e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;const e=[];let t=0;for(let n=0,i=this.curves.length;n<i;n++)t+=this.curves[n].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){const t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){const t=[];let n;for(let i=0,r=this.curves;i<r.length;i++){const a=r[i],o=a.isEllipseCurve?e*2:a.isLineCurve||a.isLineCurve3?1:a.isSplineCurve?e*a.points.length:e,l=a.getPoints(o);for(let c=0;c<l.length;c++){const h=l[c];n&&n.equals(h)||(t.push(h),n=h)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){const i=e.curves[t];this.curves.push(i.clone())}return this.autoClose=e.autoClose,this.cacheLengths=null,this}toJSON(){const e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,n=this.curves.length;t<n;t++){const i=this.curves[t];e.curves.push(i.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){const i=e.curves[t];this.curves.push(new ml[i.type]().fromJSON(i))}return this.cacheLengths=null,this}}class ch extends yp{constructor(e){super(),this.type="Path",this.currentPoint=new ne,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let t=1,n=e.length;t<n;t++)this.lineTo(e[t].x,e[t].y);return this}moveTo(e,t){return this.currentPoint.set(e,t),this}lineTo(e,t){const n=new zu(this.currentPoint.clone(),new ne(e,t));return this.curves.push(n),this.currentPoint.set(e,t),this}quadraticCurveTo(e,t,n,i){const r=new Bu(this.currentPoint.clone(),new ne(e,t),new ne(n,i));return this.curves.push(r),this.currentPoint.set(n,i),this}bezierCurveTo(e,t,n,i,r,a){const o=new Ou(this.currentPoint.clone(),new ne(e,t),new ne(n,i),new ne(r,a));return this.curves.push(o),this.currentPoint.set(r,a),this}splineThru(e){const t=[this.currentPoint.clone()].concat(e),n=new Hu(t);return this.curves.push(n),this.currentPoint.copy(e[e.length-1]),this}arc(e,t,n,i,r,a){const o=this.currentPoint.x,l=this.currentPoint.y;return this.absarc(e+o,t+l,n,i,r,a),this}absarc(e,t,n,i,r,a){return this.absellipse(e,t,n,n,i,r,a),this}ellipse(e,t,n,i,r,a,o,l){const c=this.currentPoint.x,h=this.currentPoint.y;return this.absellipse(e+c,t+h,n,i,r,a,o,l),this}absellipse(e,t,n,i,r,a,o,l){const c=new tc(e,t,n,i,r,a,o,l);if(this.curves.length>0){const d=c.getPoint(0);d.equals(this.currentPoint)||this.lineTo(d.x,d.y)}this.curves.push(c);const h=c.getPoint(1);return this.currentPoint.copy(h),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){const e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}}class Gu extends ch{constructor(e){super(e),this.uuid=li(),this.type="Shape",this.holes=[]}getPointsHoles(e){const t=[];for(let n=0,i=this.holes.length;n<i;n++)t[n]=this.holes[n].getPoints(e);return t}extractPoints(e){return{shape:this.getPoints(e),holes:this.getPointsHoles(e)}}copy(e){super.copy(e),this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){const i=e.holes[t];this.holes.push(i.clone())}return this}toJSON(){const e=super.toJSON();e.uuid=this.uuid,e.holes=[];for(let t=0,n=this.holes.length;t<n;t++){const i=this.holes[t];e.holes.push(i.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.uuid=e.uuid,this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){const i=e.holes[t];this.holes.push(new ch().fromJSON(i))}return this}}function Sp(s,e,t=2){const n=e&&e.length,i=n?e[0]*t:s.length;let r=Vu(s,0,i,t,!0);const a=[];if(!r||r.next===r.prev)return a;let o,l,c;if(n&&(r=Ap(s,e,r,t)),s.length>80*t){o=s[0],l=s[1];let h=o,d=l;for(let f=t;f<i;f+=t){const u=s[f],p=s[f+1];u<o&&(o=u),p<l&&(l=p),u>h&&(h=u),p>d&&(d=p)}c=Math.max(h-o,d-l),c=c!==0?32767/c:0}return rr(r,a,t,o,l,c,0),a}function Vu(s,e,t,n,i){let r;if(i===Op(s,e,t,n)>0)for(let a=e;a<t;a+=n)r=hh(a/n|0,s[a],s[a+1],r);else for(let a=t-n;a>=e;a-=n)r=hh(a/n|0,s[a],s[a+1],r);return r&&xs(r,r.next)&&(or(r),r=r.next),r}function Oi(s,e){if(!s)return s;e||(e=s);let t=s,n;do if(n=!1,!t.steiner&&(xs(t,t.next)||It(t.prev,t,t.next)===0)){if(or(t),t=e=t.prev,t===t.next)break;n=!0}else t=t.next;while(n||t!==e);return e}function rr(s,e,t,n,i,r,a){if(!s)return;!a&&r&&Dp(s,n,i,r);let o=s;for(;s.prev!==s.next;){const l=s.prev,c=s.next;if(r?wp(s,n,i,r):bp(s)){e.push(l.i,s.i,c.i),or(s),s=c.next,o=c.next;continue}if(s=c,s===o){a?a===1?(s=Tp(Oi(s),e),rr(s,e,t,n,i,r,2)):a===2&&Ep(s,e,t,n,i,r):rr(Oi(s),e,t,n,i,r,1);break}}}function bp(s){const e=s.prev,t=s,n=s.next;if(It(e,t,n)>=0)return!1;const i=e.x,r=t.x,a=n.x,o=e.y,l=t.y,c=n.y,h=Math.min(i,r,a),d=Math.min(o,l,c),f=Math.max(i,r,a),u=Math.max(o,l,c);let p=n.next;for(;p!==e;){if(p.x>=h&&p.x<=f&&p.y>=d&&p.y<=u&&Vs(i,o,r,l,a,c,p.x,p.y)&&It(p.prev,p,p.next)>=0)return!1;p=p.next}return!0}function wp(s,e,t,n){const i=s.prev,r=s,a=s.next;if(It(i,r,a)>=0)return!1;const o=i.x,l=r.x,c=a.x,h=i.y,d=r.y,f=a.y,u=Math.min(o,l,c),p=Math.min(h,d,f),v=Math.max(o,l,c),m=Math.max(h,d,f),g=gl(u,p,e,t,n),_=gl(v,m,e,t,n);let w=s.prevZ,y=s.nextZ;for(;w&&w.z>=g&&y&&y.z<=_;){if(w.x>=u&&w.x<=v&&w.y>=p&&w.y<=m&&w!==i&&w!==a&&Vs(o,h,l,d,c,f,w.x,w.y)&&It(w.prev,w,w.next)>=0||(w=w.prevZ,y.x>=u&&y.x<=v&&y.y>=p&&y.y<=m&&y!==i&&y!==a&&Vs(o,h,l,d,c,f,y.x,y.y)&&It(y.prev,y,y.next)>=0))return!1;y=y.nextZ}for(;w&&w.z>=g;){if(w.x>=u&&w.x<=v&&w.y>=p&&w.y<=m&&w!==i&&w!==a&&Vs(o,h,l,d,c,f,w.x,w.y)&&It(w.prev,w,w.next)>=0)return!1;w=w.prevZ}for(;y&&y.z<=_;){if(y.x>=u&&y.x<=v&&y.y>=p&&y.y<=m&&y!==i&&y!==a&&Vs(o,h,l,d,c,f,y.x,y.y)&&It(y.prev,y,y.next)>=0)return!1;y=y.nextZ}return!0}function Tp(s,e){let t=s;do{const n=t.prev,i=t.next.next;!xs(n,i)&&Xu(n,t,t.next,i)&&ar(n,i)&&ar(i,n)&&(e.push(n.i,t.i,i.i),or(t),or(t.next),t=s=i),t=t.next}while(t!==s);return Oi(t)}function Ep(s,e,t,n,i,r){let a=s;do{let o=a.next.next;for(;o!==a.prev;){if(a.i!==o.i&&kp(a,o)){let l=qu(a,o);a=Oi(a,a.next),l=Oi(l,l.next),rr(a,e,t,n,i,r,0),rr(l,e,t,n,i,r,0);return}o=o.next}a=a.next}while(a!==s)}function Ap(s,e,t,n){const i=[];for(let r=0,a=e.length;r<a;r++){const o=e[r]*n,l=r<a-1?e[r+1]*n:s.length,c=Vu(s,o,l,n,!1);c===c.next&&(c.steiner=!0),i.push(Np(c))}i.sort(Rp);for(let r=0;r<i.length;r++)t=Cp(i[r],t);return t}function Rp(s,e){let t=s.x-e.x;if(t===0&&(t=s.y-e.y,t===0)){const n=(s.next.y-s.y)/(s.next.x-s.x),i=(e.next.y-e.y)/(e.next.x-e.x);t=n-i}return t}function Cp(s,e){const t=Pp(s,e);if(!t)return e;const n=qu(t,s);return Oi(n,n.next),Oi(t,t.next)}function Pp(s,e){let t=e;const n=s.x,i=s.y;let r=-1/0,a;if(xs(s,t))return t;do{if(xs(s,t.next))return t.next;if(i<=t.y&&i>=t.next.y&&t.next.y!==t.y){const d=t.x+(i-t.y)*(t.next.x-t.x)/(t.next.y-t.y);if(d<=n&&d>r&&(r=d,a=t.x<t.next.x?t:t.next,d===n))return a}t=t.next}while(t!==e);if(!a)return null;const o=a,l=a.x,c=a.y;let h=1/0;t=a;do{if(n>=t.x&&t.x>=l&&n!==t.x&&Wu(i<c?n:r,i,l,c,i<c?r:n,i,t.x,t.y)){const d=Math.abs(i-t.y)/(n-t.x);ar(t,s)&&(d<h||d===h&&(t.x>a.x||t.x===a.x&&Lp(a,t)))&&(a=t,h=d)}t=t.next}while(t!==o);return a}function Lp(s,e){return It(s.prev,s,e.prev)<0&&It(e.next,s,s.next)<0}function Dp(s,e,t,n){let i=s;do i.z===0&&(i.z=gl(i.x,i.y,e,t,n)),i.prevZ=i.prev,i.nextZ=i.next,i=i.next;while(i!==s);i.prevZ.nextZ=null,i.prevZ=null,Ip(i)}function Ip(s){let e,t=1;do{let n=s,i;s=null;let r=null;for(e=0;n;){e++;let a=n,o=0;for(let c=0;c<t&&(o++,a=a.nextZ,!!a);c++);let l=t;for(;o>0||l>0&&a;)o!==0&&(l===0||!a||n.z<=a.z)?(i=n,n=n.nextZ,o--):(i=a,a=a.nextZ,l--),r?r.nextZ=i:s=i,i.prevZ=r,r=i;n=a}r.nextZ=null,t*=2}while(e>1);return s}function gl(s,e,t,n,i){return s=(s-t)*i|0,e=(e-n)*i|0,s=(s|s<<8)&16711935,s=(s|s<<4)&252645135,s=(s|s<<2)&858993459,s=(s|s<<1)&1431655765,e=(e|e<<8)&16711935,e=(e|e<<4)&252645135,e=(e|e<<2)&858993459,e=(e|e<<1)&1431655765,s|e<<1}function Np(s){let e=s,t=s;do(e.x<t.x||e.x===t.x&&e.y<t.y)&&(t=e),e=e.next;while(e!==s);return t}function Wu(s,e,t,n,i,r,a,o){return(i-a)*(e-o)>=(s-a)*(r-o)&&(s-a)*(n-o)>=(t-a)*(e-o)&&(t-a)*(r-o)>=(i-a)*(n-o)}function Vs(s,e,t,n,i,r,a,o){return!(s===a&&e===o)&&Wu(s,e,t,n,i,r,a,o)}function kp(s,e){return s.next.i!==e.i&&s.prev.i!==e.i&&!Up(s,e)&&(ar(s,e)&&ar(e,s)&&Fp(s,e)&&(It(s.prev,s,e.prev)||It(s,e.prev,e))||xs(s,e)&&It(s.prev,s,s.next)>0&&It(e.prev,e,e.next)>0)}function It(s,e,t){return(e.y-s.y)*(t.x-e.x)-(e.x-s.x)*(t.y-e.y)}function xs(s,e){return s.x===e.x&&s.y===e.y}function Xu(s,e,t,n){const i=Wr(It(s,e,t)),r=Wr(It(s,e,n)),a=Wr(It(t,n,s)),o=Wr(It(t,n,e));return!!(i!==r&&a!==o||i===0&&Vr(s,t,e)||r===0&&Vr(s,n,e)||a===0&&Vr(t,s,n)||o===0&&Vr(t,e,n))}function Vr(s,e,t){return e.x<=Math.max(s.x,t.x)&&e.x>=Math.min(s.x,t.x)&&e.y<=Math.max(s.y,t.y)&&e.y>=Math.min(s.y,t.y)}function Wr(s){return s>0?1:s<0?-1:0}function Up(s,e){let t=s;do{if(t.i!==s.i&&t.next.i!==s.i&&t.i!==e.i&&t.next.i!==e.i&&Xu(t,t.next,s,e))return!0;t=t.next}while(t!==s);return!1}function ar(s,e){return It(s.prev,s,s.next)<0?It(s,e,s.next)>=0&&It(s,s.prev,e)>=0:It(s,e,s.prev)<0||It(s,s.next,e)<0}function Fp(s,e){let t=s,n=!1;const i=(s.x+e.x)/2,r=(s.y+e.y)/2;do t.y>r!=t.next.y>r&&t.next.y!==t.y&&i<(t.next.x-t.x)*(r-t.y)/(t.next.y-t.y)+t.x&&(n=!n),t=t.next;while(t!==s);return n}function qu(s,e){const t=xl(s.i,s.x,s.y),n=xl(e.i,e.x,e.y),i=s.next,r=e.prev;return s.next=e,e.prev=s,t.next=i,i.prev=t,n.next=t,t.prev=n,r.next=n,n.prev=r,n}function hh(s,e,t,n){const i=xl(s,e,t);return n?(i.next=n.next,i.prev=n,n.next.prev=i,n.next=i):(i.prev=i,i.next=i),i}function or(s){s.next.prev=s.prev,s.prev.next=s.next,s.prevZ&&(s.prevZ.nextZ=s.nextZ),s.nextZ&&(s.nextZ.prevZ=s.prevZ)}function xl(s,e,t){return{i:s,x:e,y:t,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function Op(s,e,t,n){let i=0;for(let r=e,a=t-n;r<t;r+=n)i+=(s[a]-s[r])*(s[r+1]+s[a+1]),a=r;return i}class zp{static triangulate(e,t,n=2){return Sp(e,t,n)}}class hs{static area(e){const t=e.length;let n=0;for(let i=t-1,r=0;r<t;i=r++)n+=e[i].x*e[r].y-e[r].x*e[i].y;return n*.5}static isClockWise(e){return hs.area(e)<0}static triangulateShape(e,t){const n=[],i=[],r=[];uh(e),dh(n,e);let a=e.length;t.forEach(uh);for(let l=0;l<t.length;l++)i.push(a),a+=t[l].length,dh(n,t[l]);const o=zp.triangulate(n,i);for(let l=0;l<o.length;l+=3)r.push(o.slice(l,l+3));return r}}function uh(s){const e=s.length;e>2&&s[e-1].equals(s[0])&&s.pop()}function dh(s,e){for(let t=0;t<e.length;t++)s.push(e[t].x),s.push(e[t].y)}class ic extends zt{constructor(e=new Gu([new ne(.5,.5),new ne(-.5,.5),new ne(-.5,-.5),new ne(.5,-.5)]),t={}){super(),this.type="ExtrudeGeometry",this.parameters={shapes:e,options:t},e=Array.isArray(e)?e:[e];const n=this,i=[],r=[];for(let o=0,l=e.length;o<l;o++){const c=e[o];a(c)}this.setAttribute("position",new vt(i,3)),this.setAttribute("uv",new vt(r,2)),this.computeVertexNormals();function a(o){const l=[],c=t.curveSegments!==void 0?t.curveSegments:12,h=t.steps!==void 0?t.steps:1,d=t.depth!==void 0?t.depth:1;let f=t.bevelEnabled!==void 0?t.bevelEnabled:!0,u=t.bevelThickness!==void 0?t.bevelThickness:.2,p=t.bevelSize!==void 0?t.bevelSize:u-.1,v=t.bevelOffset!==void 0?t.bevelOffset:0,m=t.bevelSegments!==void 0?t.bevelSegments:3;const g=t.extrudePath,_=t.UVGenerator!==void 0?t.UVGenerator:Bp;let w,y=!1,E,T,x,b;if(g){w=g.getSpacedPoints(h),y=!0,f=!1;const ee=g.isCatmullRomCurve3?g.closed:!1;E=g.computeFrenetFrames(h,ee),T=new C,x=new C,b=new C}f||(m=0,u=0,p=0,v=0);const D=o.extractPoints(c);let R=D.shape;const I=D.holes;if(!hs.isClockWise(R)){R=R.reverse();for(let ee=0,ue=I.length;ee<ue;ee++){const le=I[ee];hs.isClockWise(le)&&(I[ee]=le.reverse())}}function H(ee){const le=10000000000000001e-36;let Te=ee[0];for(let ve=1;ve<=ee.length;ve++){const Je=ve%ee.length,Ie=ee[Je],at=Ie.x-Te.x,ot=Ie.y-Te.y,_t=at*at+ot*ot,k=Math.max(Math.abs(Ie.x),Math.abs(Ie.y),Math.abs(Te.x),Math.abs(Te.y)),kt=le*k*k;if(_t<=kt){ee.splice(Je,1),ve--;continue}Te=Ie}}H(R),I.forEach(H);const L=I.length,B=R;for(let ee=0;ee<L;ee++){const ue=I[ee];R=R.concat(ue)}function q(ee,ue,le){return ue||ft("ExtrudeGeometry: vec does not exist"),ee.clone().addScaledVector(ue,le)}const G=R.length;function ie(ee,ue,le){let Te,ve,Je;const Ie=ee.x-ue.x,at=ee.y-ue.y,ot=le.x-ee.x,_t=le.y-ee.y,k=Ie*Ie+at*at,kt=Ie*_t-at*ot;if(Math.abs(kt)>Number.EPSILON){const it=Math.sqrt(k),Et=Math.sqrt(ot*ot+_t*_t),me=ue.x-at/it,Nt=ue.y+Ie/it,Oe=le.x-_t/Et,We=le.y+ot/Et,A=((Oe-me)*_t-(We-Nt)*ot)/(Ie*_t-at*ot);Te=me+Ie*A-ee.x,ve=Nt+at*A-ee.y;const M=Te*Te+ve*ve;if(M<=2)return new ne(Te,ve);Je=Math.sqrt(M/2)}else{let it=!1;Ie>Number.EPSILON?ot>Number.EPSILON&&(it=!0):Ie<-Number.EPSILON?ot<-Number.EPSILON&&(it=!0):Math.sign(at)===Math.sign(_t)&&(it=!0),it?(Te=-at,ve=Ie,Je=Math.sqrt(k)):(Te=Ie,ve=at,Je=Math.sqrt(k/2))}return new ne(Te/Je,ve/Je)}const X=[];for(let ee=0,ue=B.length,le=ue-1,Te=ee+1;ee<ue;ee++,le++,Te++)le===ue&&(le=0),Te===ue&&(Te=0),X[ee]=ie(B[ee],B[le],B[Te]);const j=[];let te,Ee=X.concat();for(let ee=0,ue=L;ee<ue;ee++){const le=I[ee];te=[];for(let Te=0,ve=le.length,Je=ve-1,Ie=Te+1;Te<ve;Te++,Je++,Ie++)Je===ve&&(Je=0),Ie===ve&&(Ie=0),te[Te]=ie(le[Te],le[Je],le[Ie]);j.push(te),Ee=Ee.concat(te)}let Be;if(m===0)Be=hs.triangulateShape(B,I);else{const ee=[],ue=[];for(let le=0;le<m;le++){const Te=le/m,ve=u*Math.cos(Te*Math.PI/2),Je=p*Math.sin(Te*Math.PI/2)+v;for(let Ie=0,at=B.length;Ie<at;Ie++){const ot=q(B[Ie],X[Ie],Je);Fe(ot.x,ot.y,-ve),Te===0&&ee.push(ot)}for(let Ie=0,at=L;Ie<at;Ie++){const ot=I[Ie];te=j[Ie];const _t=[];for(let k=0,kt=ot.length;k<kt;k++){const it=q(ot[k],te[k],Je);Fe(it.x,it.y,-ve),Te===0&&_t.push(it)}Te===0&&ue.push(_t)}}Be=hs.triangulateShape(ee,ue)}const $=Be.length,_e=p+v;for(let ee=0;ee<G;ee++){const ue=f?q(R[ee],Ee[ee],_e):R[ee];y?(x.copy(E.normals[0]).multiplyScalar(ue.x),T.copy(E.binormals[0]).multiplyScalar(ue.y),b.copy(w[0]).add(x).add(T),Fe(b.x,b.y,b.z)):Fe(ue.x,ue.y,0)}for(let ee=1;ee<=h;ee++)for(let ue=0;ue<G;ue++){const le=f?q(R[ue],Ee[ue],_e):R[ue];y?(x.copy(E.normals[ee]).multiplyScalar(le.x),T.copy(E.binormals[ee]).multiplyScalar(le.y),b.copy(w[ee]).add(x).add(T),Fe(b.x,b.y,b.z)):Fe(le.x,le.y,d/h*ee)}for(let ee=m-1;ee>=0;ee--){const ue=ee/m,le=u*Math.cos(ue*Math.PI/2),Te=p*Math.sin(ue*Math.PI/2)+v;for(let ve=0,Je=B.length;ve<Je;ve++){const Ie=q(B[ve],X[ve],Te);Fe(Ie.x,Ie.y,d+le)}for(let ve=0,Je=I.length;ve<Je;ve++){const Ie=I[ve];te=j[ve];for(let at=0,ot=Ie.length;at<ot;at++){const _t=q(Ie[at],te[at],Te);y?Fe(_t.x,_t.y+w[h-1].y,w[h-1].x+le):Fe(_t.x,_t.y,d+le)}}}Ae(),Ue();function Ae(){const ee=i.length/3;if(f){let ue=0,le=G*ue;for(let Te=0;Te<$;Te++){const ve=Be[Te];Pt(ve[2]+le,ve[1]+le,ve[0]+le)}ue=h+m*2,le=G*ue;for(let Te=0;Te<$;Te++){const ve=Be[Te];Pt(ve[0]+le,ve[1]+le,ve[2]+le)}}else{for(let ue=0;ue<$;ue++){const le=Be[ue];Pt(le[2],le[1],le[0])}for(let ue=0;ue<$;ue++){const le=Be[ue];Pt(le[0]+G*h,le[1]+G*h,le[2]+G*h)}}n.addGroup(ee,i.length/3-ee,0)}function Ue(){const ee=i.length/3;let ue=0;Se(B,ue),ue+=B.length;for(let le=0,Te=I.length;le<Te;le++){const ve=I[le];Se(ve,ue),ue+=ve.length}n.addGroup(ee,i.length/3-ee,1)}function Se(ee,ue){let le=ee.length;for(;--le>=0;){const Te=le;let ve=le-1;ve<0&&(ve=ee.length-1);for(let Je=0,Ie=h+m*2;Je<Ie;Je++){const at=G*Je,ot=G*(Je+1),_t=ue+Te+at,k=ue+ve+at,kt=ue+ve+ot,it=ue+Te+ot;He(_t,k,kt,it)}}}function Fe(ee,ue,le){l.push(ee),l.push(ue),l.push(le)}function Pt(ee,ue,le){nt(ee),nt(ue),nt(le);const Te=i.length/3,ve=_.generateTopUV(n,i,Te-3,Te-2,Te-1);rt(ve[0]),rt(ve[1]),rt(ve[2])}function He(ee,ue,le,Te){nt(ee),nt(ue),nt(Te),nt(ue),nt(le),nt(Te);const ve=i.length/3,Je=_.generateSideWallUV(n,i,ve-6,ve-3,ve-2,ve-1);rt(Je[0]),rt(Je[1]),rt(Je[3]),rt(Je[1]),rt(Je[2]),rt(Je[3])}function nt(ee){i.push(l[ee*3+0]),i.push(l[ee*3+1]),i.push(l[ee*3+2])}function rt(ee){r.push(ee.x),r.push(ee.y)}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){const e=super.toJSON(),t=this.parameters.shapes,n=this.parameters.options;return Hp(t,n,e)}static fromJSON(e,t){const n=[];for(let r=0,a=e.shapes.length;r<a;r++){const o=t[e.shapes[r]];n.push(o)}const i=e.options.extrudePath;return i!==void 0&&(e.options.extrudePath=new ml[i.type]().fromJSON(i)),new ic(n,e.options)}}const Bp={generateTopUV:function(s,e,t,n,i){const r=e[t*3],a=e[t*3+1],o=e[n*3],l=e[n*3+1],c=e[i*3],h=e[i*3+1];return[new ne(r,a),new ne(o,l),new ne(c,h)]},generateSideWallUV:function(s,e,t,n,i,r){const a=e[t*3],o=e[t*3+1],l=e[t*3+2],c=e[n*3],h=e[n*3+1],d=e[n*3+2],f=e[i*3],u=e[i*3+1],p=e[i*3+2],v=e[r*3],m=e[r*3+1],g=e[r*3+2];return Math.abs(o-h)<Math.abs(a-c)?[new ne(a,1-l),new ne(c,1-d),new ne(f,1-p),new ne(v,1-g)]:[new ne(o,1-l),new ne(h,1-d),new ne(u,1-p),new ne(m,1-g)]}};function Hp(s,e,t){if(t.shapes=[],Array.isArray(s))for(let n=0,i=s.length;n<i;n++){const r=s[n];t.shapes.push(r.uuid)}else t.shapes.push(s.uuid);return t.options=Object.assign({},e),e.extrudePath!==void 0&&(t.options.extrudePath=e.extrudePath.toJSON()),t}class pr extends fr{constructor(e=1,t=0){const n=(1+Math.sqrt(5))/2,i=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1],r=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(i,r,e,t),this.type="IcosahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new pr(e.radius,e.detail)}}class ds extends fr{constructor(e=1,t=0){const n=[1,0,0,-1,0,0,0,1,0,0,-1,0,0,0,1,0,0,-1],i=[0,2,4,0,4,3,0,3,5,0,5,2,1,2,5,1,5,3,1,3,4,1,4,2];super(n,i,e,t),this.type="OctahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new ds(e.radius,e.detail)}}class Hi extends zt{constructor(e=1,t=1,n=1,i=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:n,heightSegments:i};const r=e/2,a=t/2,o=Math.floor(n),l=Math.floor(i),c=o+1,h=l+1,d=e/o,f=t/l,u=[],p=[],v=[],m=[];for(let g=0;g<h;g++){const _=g*f-a;for(let w=0;w<c;w++){const y=w*d-r;p.push(y,-_,0),v.push(0,0,1),m.push(w/o),m.push(1-g/l)}}for(let g=0;g<l;g++)for(let _=0;_<o;_++){const w=_+c*g,y=_+c*(g+1),E=_+1+c*(g+1),T=_+1+c*g;u.push(w,y,T),u.push(y,E,T)}this.setIndex(u),this.setAttribute("position",new vt(p,3)),this.setAttribute("normal",new vt(v,3)),this.setAttribute("uv",new vt(m,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Hi(e.width,e.height,e.widthSegments,e.heightSegments)}}class Ra extends zt{constructor(e=.5,t=1,n=32,i=1,r=0,a=Math.PI*2){super(),this.type="RingGeometry",this.parameters={innerRadius:e,outerRadius:t,thetaSegments:n,phiSegments:i,thetaStart:r,thetaLength:a},n=Math.max(3,n),i=Math.max(1,i);const o=[],l=[],c=[],h=[];let d=e;const f=(t-e)/i,u=new C,p=new ne;for(let v=0;v<=i;v++){for(let m=0;m<=n;m++){const g=r+m/n*a;u.x=d*Math.cos(g),u.y=d*Math.sin(g),l.push(u.x,u.y,u.z),c.push(0,0,1),p.x=(u.x/t+1)/2,p.y=(u.y/t+1)/2,h.push(p.x,p.y)}d+=f}for(let v=0;v<i;v++){const m=v*(n+1);for(let g=0;g<n;g++){const _=g+m,w=_,y=_+n+1,E=_+n+2,T=_+1;o.push(w,y,T),o.push(y,E,T)}}this.setIndex(o),this.setAttribute("position",new vt(l,3)),this.setAttribute("normal",new vt(c,3)),this.setAttribute("uv",new vt(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Ra(e.innerRadius,e.outerRadius,e.thetaSegments,e.phiSegments,e.thetaStart,e.thetaLength)}}class An extends zt{constructor(e=1,t=32,n=16,i=0,r=Math.PI*2,a=0,o=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:i,phiLength:r,thetaStart:a,thetaLength:o},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));const l=Math.min(a+o,Math.PI);let c=0;const h=[],d=new C,f=new C,u=[],p=[],v=[],m=[];for(let g=0;g<=n;g++){const _=[],w=g/n,y=a+w*o,E=e*Math.cos(y),T=Math.sqrt(e*e-E*E);let x=0;g===0&&a===0?x=.5/t:g===n&&l===Math.PI&&(x=-.5/t);for(let b=0;b<=t;b++){const D=b/t,R=i+D*r;d.x=-T*Math.cos(R),d.y=E,d.z=T*Math.sin(R),p.push(d.x,d.y,d.z),f.copy(d).normalize(),v.push(f.x,f.y,f.z),m.push(D+x,1-w),_.push(c++)}h.push(_)}for(let g=0;g<n;g++)for(let _=0;_<t;_++){const w=h[g][_+1],y=h[g][_],E=h[g+1][_],T=h[g+1][_+1];(g!==0||a>0)&&u.push(w,y,T),(g!==n-1||l<Math.PI)&&u.push(y,E,T)}this.setIndex(u),this.setAttribute("position",new vt(p,3)),this.setAttribute("normal",new vt(v,3)),this.setAttribute("uv",new vt(m,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new An(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}}class Bn extends zt{constructor(e=1,t=.4,n=12,i=48,r=Math.PI*2,a=0,o=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:e,tube:t,radialSegments:n,tubularSegments:i,arc:r,thetaStart:a,thetaLength:o},n=Math.floor(n),i=Math.floor(i);const l=[],c=[],h=[],d=[],f=new C,u=new C,p=new C;for(let v=0;v<=n;v++){const m=a+v/n*o;for(let g=0;g<=i;g++){const _=g/i*r;u.x=(e+t*Math.cos(m))*Math.cos(_),u.y=(e+t*Math.cos(m))*Math.sin(_),u.z=t*Math.sin(m),c.push(u.x,u.y,u.z),f.x=e*Math.cos(_),f.y=e*Math.sin(_),p.subVectors(u,f).normalize(),h.push(p.x,p.y,p.z),d.push(g/i),d.push(v/n)}}for(let v=1;v<=n;v++)for(let m=1;m<=i;m++){const g=(i+1)*v+m-1,_=(i+1)*(v-1)+m-1,w=(i+1)*(v-1)+m,y=(i+1)*v+m;l.push(g,_,y),l.push(_,w,y)}this.setIndex(l),this.setAttribute("position",new vt(c,3)),this.setAttribute("normal",new vt(h,3)),this.setAttribute("uv",new vt(d,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Bn(e.radius,e.tube,e.radialSegments,e.tubularSegments,e.arc,e.thetaStart,e.thetaLength)}}function vs(s){const e={};for(const t in s){e[t]={};for(const n in s[t]){const i=s[t][n];if(fh(i))i.isRenderTargetTexture?(Ve("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][n]=null):e[t][n]=i.clone();else if(Array.isArray(i))if(fh(i[0])){const r=[];for(let a=0,o=i.length;a<o;a++)r[a]=i[a].clone();e[t][n]=r}else e[t][n]=i.slice();else e[t][n]=i}}return e}function un(s){const e={};for(let t=0;t<s.length;t++){const n=vs(s[t]);for(const i in n)e[i]=n[i]}return e}function fh(s){return s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)}function Gp(s){const e=[];for(let t=0;t<s.length;t++)e.push(s[t].clone());return e}function Yu(s){const e=s.getRenderTarget();return e===null?s.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:ht.workingColorSpace}const bi={clone:vs,merge:un};var Vp=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,Wp=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class an extends Bi{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Vp,this.fragmentShader=Wp,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=vs(e.uniforms),this.uniformsGroups=Gp(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){const t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(const i in this.uniforms){const a=this.uniforms[i].value;a&&a.isTexture?t.uniforms[i]={type:"t",value:a.toJSON(e).uuid}:a&&a.isColor?t.uniforms[i]={type:"c",value:a.getHex()}:a&&a.isVector2?t.uniforms[i]={type:"v2",value:a.toArray()}:a&&a.isVector3?t.uniforms[i]={type:"v3",value:a.toArray()}:a&&a.isVector4?t.uniforms[i]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?t.uniforms[i]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?t.uniforms[i]={type:"m4",value:a.toArray()}:t.uniforms[i]={value:a}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;const n={};for(const i in this.extensions)this.extensions[i]===!0&&(n[i]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(const n in e.uniforms){const i=e.uniforms[n];switch(this.uniforms[n]={},i.type){case"t":this.uniforms[n].value=t[i.value]||null;break;case"c":this.uniforms[n].value=new Re().setHex(i.value);break;case"v2":this.uniforms[n].value=new ne().fromArray(i.value);break;case"v3":this.uniforms[n].value=new C().fromArray(i.value);break;case"v4":this.uniforms[n].value=new Lt().fromArray(i.value);break;case"m3":this.uniforms[n].value=new $e().fromArray(i.value);break;case"m4":this.uniforms[n].value=new dt().fromArray(i.value);break;default:this.uniforms[n].value=i.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(const n in e.extensions)this.extensions[n]=e.extensions[n];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}}class $u extends an{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}}class wn extends Bi{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new Re(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Re(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=dl,this.normalScale=new ne(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new $n,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}}class Xp extends Bi{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=hf,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}}class qp extends Bi{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}}class sc extends Ht{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new Re(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){const t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}}class Zu extends sc{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Ht.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Re(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){const t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}}const uo=new dt,ph=new C,mh=new C;class Ku{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new ne(512,512),this.mapType=bn,this.map=null,this.mapPass=null,this.matrix=new dt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new sr,this._frameExtents=new ne(1,1),this._viewportCount=1,this._viewports=[new Lt(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){const t=this.camera;ph.setFromMatrixPosition(e.matrixWorld),t.position.copy(ph),mh.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(mh),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,i){uo.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(uo,e.coordinateSystem,e.reversedDepth);const r=this._frameExtents,a=i?i.z/r.x:1,o=i?i.w/r.y:1,l=i?i.x/r.x:0,c=i?i.y/r.y:0;e.coordinateSystem===nr||e.reversedDepth?t.set(.5*a,0,0,.5*a+l,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+l,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),t.multiply(uo)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){const e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}}const Xr=new C,qr=new ci,Fn=new C;class Ju extends Ht{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new dt,this.projectionMatrix=new dt,this.projectionMatrixInverse=new dt,this.coordinateSystem=Un,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(Xr,qr,Fn),Fn.x===1&&Fn.y===1&&Fn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Xr,qr,Fn.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){super.updateWorldMatrix(e,t,n),this.matrixWorld.decompose(Xr,qr,Fn),Fn.x===1&&Fn.y===1&&Fn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Xr,qr,Fn.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}}const gi=new C,gh=new ne,xh=new ne;class pn extends Ju{constructor(e=50,t=1,n=.1,i=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=n,this.far=i,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){const t=.5*this.getFilmHeight()/e;this.fov=ir*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){const e=Math.tan($s*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return ir*2*Math.atan(Math.tan($s*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){gi.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(gi.x,gi.y).multiplyScalar(-e/gi.z),gi.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(gi.x,gi.y).multiplyScalar(-e/gi.z)}getViewSize(e,t){return this.getViewBounds(e,gh,xh),t.subVectors(xh,gh)}setViewOffset(e,t,n,i,r,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=i,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const e=this.near;let t=e*Math.tan($s*.5*this.fov)/this.zoom,n=2*t,i=this.aspect*n,r=-.5*i;const a=this.view;if(this.view!==null&&this.view.enabled){const l=a.fullWidth,c=a.fullHeight;r+=a.offsetX*i/l,t-=a.offsetY*n/c,i*=a.width/l,n*=a.height/c}const o=this.filmOffset;o!==0&&(r+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+i,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){const t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}}class Yp extends Ku{constructor(){super(new pn(90,1,.5,500)),this.isPointLightShadow=!0}}class lr extends sc{constructor(e,t,n=0,i=2){super(e,t),this.isPointLight=!0,this.type="PointLight",this.distance=n,this.decay=i,this.shadow=new Yp}get power(){return this.intensity*4*Math.PI}set power(e){this.intensity=e/(4*Math.PI)}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.decay=e.decay,this.shadow=e.shadow.clone(),this}toJSON(e){const t=super.toJSON(e);return t.object.distance=this.distance,t.object.decay=this.decay,t.object.shadow=this.shadow.toJSON(),t}}class Ca extends Ju{constructor(e=-1,t=1,n=1,i=-1,r=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=i,this.near=r,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,i,r,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=i,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,i=(this.top+this.bottom)/2;let r=n-e,a=n+e,o=i+t,l=i-t;if(this.view!==null&&this.view.enabled){const c=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,a=r+c*this.view.width,o-=h*this.view.offsetY,l=o-h*this.view.height}this.projectionMatrix.makeOrthographic(r,a,o,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){const t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}}class $p extends Ku{constructor(){super(new Ca(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}}class Qu extends sc{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Ht.DEFAULT_UP),this.updateMatrix(),this.target=new Ht,this.shadow=new $p}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){const t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}}const ss=-90,rs=1;class vl extends Ht{constructor(e,t,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;const i=new pn(ss,rs,e,t);i.layers=this.layers,this.add(i);const r=new pn(ss,rs,e,t);r.layers=this.layers,this.add(r);const a=new pn(ss,rs,e,t);a.layers=this.layers,this.add(a);const o=new pn(ss,rs,e,t);o.layers=this.layers,this.add(o);const l=new pn(ss,rs,e,t);l.layers=this.layers,this.add(l);const c=new pn(ss,rs,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){const e=this.coordinateSystem,t=this.children.concat(),[n,i,r,a,o,l]=t;for(const c of t)this.remove(c);if(e===Un)n.up.set(0,1,0),n.lookAt(1,0,0),i.up.set(0,1,0),i.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(e===nr)n.up.set(0,-1,0),n.lookAt(-1,0,0),i.up.set(0,-1,0),i.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(const c of t)this.add(c),c.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();const{renderTarget:n,activeMipmapLevel:i}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());const[r,a,o,l,c,h]=this.children,d=e.getRenderTarget(),f=e.getActiveCubeFace(),u=e.getActiveMipmapLevel(),p=e.xr.enabled;e.xr.enabled=!1;const v=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let m=!1;e.isWebGLRenderer===!0?m=e.state.buffers.depth.getReversed():m=e.reversedDepthBuffer,e.setRenderTarget(n,0,i),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,r),e.setRenderTarget(n,1,i),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,i),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,i),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(n,4,i),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=v,e.setRenderTarget(n,5,i),m&&e.autoClear===!1&&e.clearDepth(),e.render(t,h),e.setRenderTarget(d,f,u),e.xr.enabled=p,n.texture.needsPMREMUpdate=!0}}class Zp extends pn{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}}class Kp{constructor(){this._previousTime=0,this._currentTime=0,this._startTime=performance.now(),this._delta=0,this._elapsed=0,this._timescale=1,this._document=null,this._pageVisibilityHandler=null}connect(e){this._document=e,e.hidden!==void 0&&(this._pageVisibilityHandler=Jp.bind(this),e.addEventListener("visibilitychange",this._pageVisibilityHandler,!1))}disconnect(){this._pageVisibilityHandler!==null&&(this._document.removeEventListener("visibilitychange",this._pageVisibilityHandler),this._pageVisibilityHandler=null),this._document=null}getDelta(){return this._delta/1e3}getElapsed(){return this._elapsed/1e3}getTimescale(){return this._timescale}setTimescale(e){return this._timescale=e,this}reset(){return this._currentTime=performance.now()-this._startTime,this}dispose(){this.disconnect()}update(e){return this._pageVisibilityHandler!==null&&this._document.hidden===!0?this._delta=0:(this._previousTime=this._currentTime,this._currentTime=(e!==void 0?e:performance.now())-this._startTime,this._delta=(this._currentTime-this._previousTime)*this._timescale,this._elapsed+=this._delta),this}}function Jp(){this._document.hidden===!1&&this.reset()}const vh=new dt;class Qp{constructor(e,t,n=0,i=1/0){this.ray=new Ql(e,t),this.near=n,this.far=i,this.camera=null,this.layers=new Kl,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,t.projectionMatrix.elements[14]).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):ft("Raycaster: Unsupported camera type: "+t.type)}setFromXRController(e){return vh.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(vh),this}intersectObject(e,t=!0,n=[]){return _l(e,this,n,t),n.sort(_h),n}intersectObjects(e,t=!0,n=[]){for(let i=0,r=e.length;i<r;i++)_l(e[i],this,n,t);return n.sort(_h),n}}function _h(s,e){return s.distance-e.distance}function _l(s,e,t,n){let i=!0;if(s.layers.test(e.layers)&&s.raycast(e,t)===!1&&(i=!1),i===!0&&n===!0){const r=s.children;for(let a=0,o=r.length;a<o;a++)_l(r[a],e,t,!0)}}function Mh(s,e,t,n){const i=jp(n);switch(t){case Mu:return s*e;case Gl:return s*e/i.components*i.byteLength;case Vl:return s*e/i.components*i.byteLength;case Fi:return s*e*2/i.components*i.byteLength;case Wl:return s*e*2/i.components*i.byteLength;case yu:return s*e*3/i.components*i.byteLength;case Vn:return s*e*4/i.components*i.byteLength;case Xl:return s*e*4/i.components*i.byteLength;case ea:case ta:return Math.floor((s+3)/4)*Math.floor((e+3)/4)*8;case na:case ia:return Math.floor((s+3)/4)*Math.floor((e+3)/4)*16;case Fo:case zo:return Math.max(s,16)*Math.max(e,8)/4;case Uo:case Oo:return Math.max(s,8)*Math.max(e,8)/2;case Bo:case Ho:case Vo:case Wo:return Math.floor((s+3)/4)*Math.floor((e+3)/4)*8;case Go:case ca:case Xo:return Math.floor((s+3)/4)*Math.floor((e+3)/4)*16;case qo:return Math.floor((s+3)/4)*Math.floor((e+3)/4)*16;case Yo:return Math.floor((s+4)/5)*Math.floor((e+3)/4)*16;case $o:return Math.floor((s+4)/5)*Math.floor((e+4)/5)*16;case Zo:return Math.floor((s+5)/6)*Math.floor((e+4)/5)*16;case Ko:return Math.floor((s+5)/6)*Math.floor((e+5)/6)*16;case Jo:return Math.floor((s+7)/8)*Math.floor((e+4)/5)*16;case Qo:return Math.floor((s+7)/8)*Math.floor((e+5)/6)*16;case jo:return Math.floor((s+7)/8)*Math.floor((e+7)/8)*16;case el:return Math.floor((s+9)/10)*Math.floor((e+4)/5)*16;case tl:return Math.floor((s+9)/10)*Math.floor((e+5)/6)*16;case nl:return Math.floor((s+9)/10)*Math.floor((e+7)/8)*16;case il:return Math.floor((s+9)/10)*Math.floor((e+9)/10)*16;case sl:return Math.floor((s+11)/12)*Math.floor((e+9)/10)*16;case rl:return Math.floor((s+11)/12)*Math.floor((e+11)/12)*16;case al:case ol:case ll:return Math.ceil(s/4)*Math.ceil(e/4)*16;case cl:case hl:return Math.ceil(s/4)*Math.ceil(e/4)*8;case ha:case ul:return Math.ceil(s/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}function jp(s){switch(s){case bn:case gu:return{byteLength:1,components:1};case tr:case xu:case on:return{byteLength:2,components:1};case Bl:case Hl:return{byteLength:2,components:4};case Yn:case zl:case kn:return{byteLength:4,components:1};case vu:case _u:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${s}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:Dl}}));typeof window<"u"&&(window.__THREE__?Ve("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=Dl);function ju(){let s=null,e=!1,t=null,n=null;function i(r,a){n=s.requestAnimationFrame(i),t(r,a)}return{start:function(){e!==!0&&t!==null&&s!==null&&(n=s.requestAnimationFrame(i),e=!0)},stop:function(){s!==null&&s.cancelAnimationFrame(n),e=!1},setAnimationLoop:function(r){t=r},setContext:function(r){s=r}}}function e0(s){const e=new WeakMap;function t(o,l){const c=o.array,h=o.usage,d=c.byteLength,f=s.createBuffer();s.bindBuffer(l,f),s.bufferData(l,c,h),o.onUploadCallback();let u;if(c instanceof Float32Array)u=s.FLOAT;else if(typeof Float16Array<"u"&&c instanceof Float16Array)u=s.HALF_FLOAT;else if(c instanceof Uint16Array)o.isFloat16BufferAttribute?u=s.HALF_FLOAT:u=s.UNSIGNED_SHORT;else if(c instanceof Int16Array)u=s.SHORT;else if(c instanceof Uint32Array)u=s.UNSIGNED_INT;else if(c instanceof Int32Array)u=s.INT;else if(c instanceof Int8Array)u=s.BYTE;else if(c instanceof Uint8Array)u=s.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)u=s.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:f,type:u,bytesPerElement:c.BYTES_PER_ELEMENT,version:o.version,size:d}}function n(o,l,c){const h=l.array,d=l.updateRanges;if(s.bindBuffer(c,o),d.length===0)s.bufferSubData(c,0,h);else{d.sort((u,p)=>u.start-p.start);let f=0;for(let u=1;u<d.length;u++){const p=d[f],v=d[u];v.start<=p.start+p.count+1?p.count=Math.max(p.count,v.start+v.count-p.start):(++f,d[f]=v)}d.length=f+1;for(let u=0,p=d.length;u<p;u++){const v=d[u];s.bufferSubData(c,v.start*h.BYTES_PER_ELEMENT,h,v.start,v.count)}l.clearUpdateRanges()}l.onUploadCallback()}function i(o){return o.isInterleavedBufferAttribute&&(o=o.data),e.get(o)}function r(o){o.isInterleavedBufferAttribute&&(o=o.data);const l=e.get(o);l&&(s.deleteBuffer(l.buffer),e.delete(o))}function a(o,l){if(o.isInterleavedBufferAttribute&&(o=o.data),o.isGLBufferAttribute){const h=e.get(o);(!h||h.version<o.version)&&e.set(o,{buffer:o.buffer,type:o.type,bytesPerElement:o.elementSize,version:o.version});return}const c=e.get(o);if(c===void 0)e.set(o,t(o,l));else if(c.version<o.version){if(c.size!==o.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,o,l),c.version=o.version}}return{get:i,remove:r,update:a}}var t0=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,n0=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,i0=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,s0=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,r0=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,a0=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,o0=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,l0=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,c0=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,h0=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,u0=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,d0=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,f0=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,p0=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,m0=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,g0=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,x0=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,v0=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,_0=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,M0=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,y0=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,S0=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,b0=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,w0=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,T0=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,E0=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,A0=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,R0=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,C0=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,P0="gl_FragColor = linearToOutputTexel( gl_FragColor );",L0=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,D0=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,I0=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,N0=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,k0=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,U0=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,F0=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,O0=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,z0=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,B0=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,H0=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,G0=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,V0=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,W0=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,X0=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,q0=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,Y0=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,$0=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Z0=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,K0=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,J0=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,Q0=`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuse = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness ) * ( 1.0 - totalScatteringDielectric );
	#else
		vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	#endif
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,j0=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,em=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,tm=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,nm=`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5;
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,im=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,sm=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,rm=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,am=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,om=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,lm=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,cm=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,hm=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,um=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,dm=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,fm=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,pm=`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,mm=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,gm=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,xm=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,vm=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,_m=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,Mm=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,ym=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Sm=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,bm=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,wm=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Tm=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Em=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Am=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Rm=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Cm=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,Pm=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Lm=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Dm=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Im=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Nm=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,km=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Um=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,Fm=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,Om=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,zm=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,Bm=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Hm=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,Gm=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Vm=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,Wm=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Xm=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,qm=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Ym=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,$m=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,Zm=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,Km=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Jm=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Qm=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,jm=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const eg=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,tg=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,ng=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,ig=`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,sg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,rg=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,ag=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,og=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,lg=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,cg=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,hg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,ug=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,dg=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,fg=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,pg=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,mg=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,gg=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,xg=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,vg=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,_g=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Mg=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,yg=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,Sg=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,bg=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,wg=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,Tg=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Eg=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Ag=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Rg=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,Cg=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Pg=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Lg=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Dg=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Ig=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,tt={alphahash_fragment:t0,alphahash_pars_fragment:n0,alphamap_fragment:i0,alphamap_pars_fragment:s0,alphatest_fragment:r0,alphatest_pars_fragment:a0,aomap_fragment:o0,aomap_pars_fragment:l0,batching_pars_vertex:c0,batching_vertex:h0,begin_vertex:u0,beginnormal_vertex:d0,bsdfs:f0,iridescence_fragment:p0,bumpmap_pars_fragment:m0,clipping_planes_fragment:g0,clipping_planes_pars_fragment:x0,clipping_planes_pars_vertex:v0,clipping_planes_vertex:_0,color_fragment:M0,color_pars_fragment:y0,color_pars_vertex:S0,color_vertex:b0,common:w0,defaultnormal_vertex:T0,displacementmap_pars_vertex:E0,displacementmap_vertex:A0,emissivemap_fragment:R0,emissivemap_pars_fragment:C0,colorspace_fragment:P0,colorspace_pars_fragment:L0,envmap_fragment:D0,envmap_common_pars_fragment:I0,envmap_pars_fragment:N0,envmap_pars_vertex:k0,envmap_physical_pars_fragment:q0,envmap_vertex:U0,fog_vertex:F0,fog_pars_vertex:O0,fog_fragment:z0,fog_pars_fragment:B0,gradientmap_pars_fragment:H0,lightmap_pars_fragment:G0,lights_lambert_fragment:V0,lights_lambert_pars_fragment:W0,lights_pars_begin:X0,lights_toon_fragment:Y0,lights_toon_pars_fragment:$0,lights_phong_fragment:Z0,lights_phong_pars_fragment:K0,lights_physical_fragment:J0,lights_physical_pars_fragment:Q0,lights_fragment_begin:j0,lights_fragment_maps:em,lights_fragment_end:tm,lightprobes_pars_fragment:nm,logdepthbuf_fragment:im,logdepthbuf_pars_fragment:sm,logdepthbuf_pars_vertex:rm,logdepthbuf_vertex:am,map_fragment:om,map_pars_fragment:lm,map_particle_fragment:cm,map_particle_pars_fragment:hm,metalnessmap_fragment:um,metalnessmap_pars_fragment:dm,morphinstance_vertex:fm,morphcolor_vertex:pm,morphnormal_vertex:mm,morphtarget_pars_vertex:gm,morphtarget_vertex:xm,normal_fragment_begin:vm,normal_fragment_maps:_m,normal_pars_fragment:Mm,normal_pars_vertex:ym,normal_vertex:Sm,normalmap_pars_fragment:bm,clearcoat_normal_fragment_begin:wm,clearcoat_normal_fragment_maps:Tm,clearcoat_pars_fragment:Em,iridescence_pars_fragment:Am,opaque_fragment:Rm,packing:Cm,premultiplied_alpha_fragment:Pm,project_vertex:Lm,dithering_fragment:Dm,dithering_pars_fragment:Im,roughnessmap_fragment:Nm,roughnessmap_pars_fragment:km,shadowmap_pars_fragment:Um,shadowmap_pars_vertex:Fm,shadowmap_vertex:Om,shadowmask_pars_fragment:zm,skinbase_vertex:Bm,skinning_pars_vertex:Hm,skinning_vertex:Gm,skinnormal_vertex:Vm,specularmap_fragment:Wm,specularmap_pars_fragment:Xm,tonemapping_fragment:qm,tonemapping_pars_fragment:Ym,transmission_fragment:$m,transmission_pars_fragment:Zm,uv_pars_fragment:Km,uv_pars_vertex:Jm,uv_vertex:Qm,worldpos_vertex:jm,background_vert:eg,background_frag:tg,backgroundCube_vert:ng,backgroundCube_frag:ig,cube_vert:sg,cube_frag:rg,depth_vert:ag,depth_frag:og,distance_vert:lg,distance_frag:cg,equirect_vert:hg,equirect_frag:ug,linedashed_vert:dg,linedashed_frag:fg,meshbasic_vert:pg,meshbasic_frag:mg,meshlambert_vert:gg,meshlambert_frag:xg,meshmatcap_vert:vg,meshmatcap_frag:_g,meshnormal_vert:Mg,meshnormal_frag:yg,meshphong_vert:Sg,meshphong_frag:bg,meshphysical_vert:wg,meshphysical_frag:Tg,meshtoon_vert:Eg,meshtoon_frag:Ag,points_vert:Rg,points_frag:Cg,shadow_vert:Pg,shadow_frag:Lg,sprite_vert:Dg,sprite_frag:Ig},ye={common:{diffuse:{value:new Re(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new $e},alphaMap:{value:null},alphaMapTransform:{value:new $e},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new $e}},envmap:{envMap:{value:null},envMapRotation:{value:new $e},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new $e}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new $e}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new $e},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new $e},normalScale:{value:new ne(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new $e},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new $e}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new $e}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new $e}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Re(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new Re(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new $e},alphaTest:{value:0},uvTransform:{value:new $e}},sprite:{diffuse:{value:new Re(16777215)},opacity:{value:1},center:{value:new ne(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new $e},alphaMap:{value:null},alphaMapTransform:{value:new $e},alphaTest:{value:0}}},Hn={basic:{uniforms:un([ye.common,ye.specularmap,ye.envmap,ye.aomap,ye.lightmap,ye.fog]),vertexShader:tt.meshbasic_vert,fragmentShader:tt.meshbasic_frag},lambert:{uniforms:un([ye.common,ye.specularmap,ye.envmap,ye.aomap,ye.lightmap,ye.emissivemap,ye.bumpmap,ye.normalmap,ye.displacementmap,ye.fog,ye.lights,{emissive:{value:new Re(0)},envMapIntensity:{value:1}}]),vertexShader:tt.meshlambert_vert,fragmentShader:tt.meshlambert_frag},phong:{uniforms:un([ye.common,ye.specularmap,ye.envmap,ye.aomap,ye.lightmap,ye.emissivemap,ye.bumpmap,ye.normalmap,ye.displacementmap,ye.fog,ye.lights,{emissive:{value:new Re(0)},specular:{value:new Re(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:tt.meshphong_vert,fragmentShader:tt.meshphong_frag},standard:{uniforms:un([ye.common,ye.envmap,ye.aomap,ye.lightmap,ye.emissivemap,ye.bumpmap,ye.normalmap,ye.displacementmap,ye.roughnessmap,ye.metalnessmap,ye.fog,ye.lights,{emissive:{value:new Re(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:tt.meshphysical_vert,fragmentShader:tt.meshphysical_frag},toon:{uniforms:un([ye.common,ye.aomap,ye.lightmap,ye.emissivemap,ye.bumpmap,ye.normalmap,ye.displacementmap,ye.gradientmap,ye.fog,ye.lights,{emissive:{value:new Re(0)}}]),vertexShader:tt.meshtoon_vert,fragmentShader:tt.meshtoon_frag},matcap:{uniforms:un([ye.common,ye.bumpmap,ye.normalmap,ye.displacementmap,ye.fog,{matcap:{value:null}}]),vertexShader:tt.meshmatcap_vert,fragmentShader:tt.meshmatcap_frag},points:{uniforms:un([ye.points,ye.fog]),vertexShader:tt.points_vert,fragmentShader:tt.points_frag},dashed:{uniforms:un([ye.common,ye.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:tt.linedashed_vert,fragmentShader:tt.linedashed_frag},depth:{uniforms:un([ye.common,ye.displacementmap]),vertexShader:tt.depth_vert,fragmentShader:tt.depth_frag},normal:{uniforms:un([ye.common,ye.bumpmap,ye.normalmap,ye.displacementmap,{opacity:{value:1}}]),vertexShader:tt.meshnormal_vert,fragmentShader:tt.meshnormal_frag},sprite:{uniforms:un([ye.sprite,ye.fog]),vertexShader:tt.sprite_vert,fragmentShader:tt.sprite_frag},background:{uniforms:{uvTransform:{value:new $e},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:tt.background_vert,fragmentShader:tt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new $e}},vertexShader:tt.backgroundCube_vert,fragmentShader:tt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:tt.cube_vert,fragmentShader:tt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:tt.equirect_vert,fragmentShader:tt.equirect_frag},distance:{uniforms:un([ye.common,ye.displacementmap,{referencePosition:{value:new C},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:tt.distance_vert,fragmentShader:tt.distance_frag},shadow:{uniforms:un([ye.lights,ye.fog,{color:{value:new Re(0)},opacity:{value:1}}]),vertexShader:tt.shadow_vert,fragmentShader:tt.shadow_frag}};Hn.physical={uniforms:un([Hn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new $e},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new $e},clearcoatNormalScale:{value:new ne(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new $e},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new $e},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new $e},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new $e},sheen:{value:0},sheenColor:{value:new Re(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new $e},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new $e},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new $e},transmissionSamplerSize:{value:new ne},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new $e},attenuationDistance:{value:0},attenuationColor:{value:new Re(0)},specularColor:{value:new Re(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new $e},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new $e},anisotropyVector:{value:new ne},anisotropyMap:{value:null},anisotropyMapTransform:{value:new $e}}]),vertexShader:tt.meshphysical_vert,fragmentShader:tt.meshphysical_frag};const Yr={r:0,b:0,g:0},Ng=new dt,ed=new $e;ed.set(-1,0,0,0,1,0,0,0,1);function kg(s,e,t,n,i,r){const a=new Re(0);let o=i===!0?0:1,l,c,h=null,d=0,f=null;function u(_){let w=_.isScene===!0?_.background:null;if(w&&w.isTexture){const y=_.backgroundBlurriness>0;w=e.get(w,y)}return w}function p(_){let w=!1;const y=u(_);y===null?m(a,o):y&&y.isColor&&(m(y,1),w=!0);const E=s.xr.getEnvironmentBlendMode();E==="additive"?t.buffers.color.setClear(0,0,0,1,r):E==="alpha-blend"&&t.buffers.color.setClear(0,0,0,0,r),(s.autoClear||w)&&(t.buffers.depth.setTest(!0),t.buffers.depth.setMask(!0),t.buffers.color.setMask(!0),s.clear(s.autoClearColor,s.autoClearDepth,s.autoClearStencil))}function v(_,w){const y=u(w);y&&y.isCubeTexture?(c===void 0&&(c=new ut(new oe(1,1,1),new an({name:"BackgroundCubeMaterial",uniforms:vs(Hn.backgroundCube.uniforms),vertexShader:Hn.backgroundCube.vertexShader,fragmentShader:Hn.backgroundCube.fragmentShader,side:dn,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),c.geometry.deleteAttribute("uv"),c.onBeforeRender=function(E,T,x){this.matrixWorld.copyPosition(x.matrixWorld)},Object.defineProperty(c.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),n.update(c)),c.material.uniforms.envMap.value=y,c.material.uniforms.backgroundBlurriness.value=w.backgroundBlurriness,c.material.uniforms.backgroundIntensity.value=w.backgroundIntensity,c.material.uniforms.backgroundRotation.value.setFromMatrix4(Ng.makeRotationFromEuler(w.backgroundRotation)).transpose(),y.isRenderTargetTexture===!1&&c.material.uniforms.backgroundRotation.value.premultiply(ed),c.material.toneMapped=ht.getTransfer(y.colorSpace)!==yt,(h!==y||d!==y.version||f!==s.toneMapping)&&(c.material.needsUpdate=!0,h=y,d=y.version,f=s.toneMapping),c.layers.enableAll(),_.unshift(c,c.geometry,c.material,0,0,null)):y&&y.isTexture&&(l===void 0&&(l=new ut(new Hi(2,2),new an({name:"BackgroundMaterial",uniforms:vs(Hn.background.uniforms),vertexShader:Hn.background.vertexShader,fragmentShader:Hn.background.fragmentShader,side:Ui,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),n.update(l)),l.material.uniforms.t2D.value=y,l.material.uniforms.backgroundIntensity.value=w.backgroundIntensity,l.material.toneMapped=ht.getTransfer(y.colorSpace)!==yt,y.matrixAutoUpdate===!0&&y.updateMatrix(),l.material.uniforms.uvTransform.value.copy(y.matrix),(h!==y||d!==y.version||f!==s.toneMapping)&&(l.material.needsUpdate=!0,h=y,d=y.version,f=s.toneMapping),l.layers.enableAll(),_.unshift(l,l.geometry,l.material,0,0,null))}function m(_,w){_.getRGB(Yr,Yu(s)),t.buffers.color.setClear(Yr.r,Yr.g,Yr.b,w,r)}function g(){c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0)}return{getClearColor:function(){return a},setClearColor:function(_,w=1){a.set(_),o=w,m(a,o)},getClearAlpha:function(){return o},setClearAlpha:function(_){o=_,m(a,o)},render:p,addToRenderList:v,dispose:g}}function Ug(s,e){const t=s.getParameter(s.MAX_VERTEX_ATTRIBS),n={},i=f(null);let r=i,a=!1;function o(I,U,H,L,B){let q=!1;const G=d(I,L,H,U);r!==G&&(r=G,c(r.object)),q=u(I,L,H,B),q&&p(I,L,H,B),B!==null&&e.update(B,s.ELEMENT_ARRAY_BUFFER),(q||a)&&(a=!1,y(I,U,H,L),B!==null&&s.bindBuffer(s.ELEMENT_ARRAY_BUFFER,e.get(B).buffer))}function l(){return s.createVertexArray()}function c(I){return s.bindVertexArray(I)}function h(I){return s.deleteVertexArray(I)}function d(I,U,H,L){const B=L.wireframe===!0;let q=n[U.id];q===void 0&&(q={},n[U.id]=q);const G=I.isInstancedMesh===!0?I.id:0;let ie=q[G];ie===void 0&&(ie={},q[G]=ie);let X=ie[H.id];X===void 0&&(X={},ie[H.id]=X);let j=X[B];return j===void 0&&(j=f(l()),X[B]=j),j}function f(I){const U=[],H=[],L=[];for(let B=0;B<t;B++)U[B]=0,H[B]=0,L[B]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:U,enabledAttributes:H,attributeDivisors:L,object:I,attributes:{},index:null}}function u(I,U,H,L){const B=r.attributes,q=U.attributes;let G=0;const ie=H.getAttributes();for(const X in ie)if(ie[X].location>=0){const te=B[X];let Ee=q[X];if(Ee===void 0&&(X==="instanceMatrix"&&I.instanceMatrix&&(Ee=I.instanceMatrix),X==="instanceColor"&&I.instanceColor&&(Ee=I.instanceColor)),te===void 0||te.attribute!==Ee||Ee&&te.data!==Ee.data)return!0;G++}return r.attributesNum!==G||r.index!==L}function p(I,U,H,L){const B={},q=U.attributes;let G=0;const ie=H.getAttributes();for(const X in ie)if(ie[X].location>=0){let te=q[X];te===void 0&&(X==="instanceMatrix"&&I.instanceMatrix&&(te=I.instanceMatrix),X==="instanceColor"&&I.instanceColor&&(te=I.instanceColor));const Ee={};Ee.attribute=te,te&&te.data&&(Ee.data=te.data),B[X]=Ee,G++}r.attributes=B,r.attributesNum=G,r.index=L}function v(){const I=r.newAttributes;for(let U=0,H=I.length;U<H;U++)I[U]=0}function m(I){g(I,0)}function g(I,U){const H=r.newAttributes,L=r.enabledAttributes,B=r.attributeDivisors;H[I]=1,L[I]===0&&(s.enableVertexAttribArray(I),L[I]=1),B[I]!==U&&(s.vertexAttribDivisor(I,U),B[I]=U)}function _(){const I=r.newAttributes,U=r.enabledAttributes;for(let H=0,L=U.length;H<L;H++)U[H]!==I[H]&&(s.disableVertexAttribArray(H),U[H]=0)}function w(I,U,H,L,B,q,G){G===!0?s.vertexAttribIPointer(I,U,H,B,q):s.vertexAttribPointer(I,U,H,L,B,q)}function y(I,U,H,L){v();const B=L.attributes,q=H.getAttributes(),G=U.defaultAttributeValues;for(const ie in q){const X=q[ie];if(X.location>=0){let j=B[ie];if(j===void 0&&(ie==="instanceMatrix"&&I.instanceMatrix&&(j=I.instanceMatrix),ie==="instanceColor"&&I.instanceColor&&(j=I.instanceColor)),j!==void 0){const te=j.normalized,Ee=j.itemSize,Be=e.get(j);if(Be===void 0)continue;const $=Be.buffer,_e=Be.type,Ae=Be.bytesPerElement,Ue=_e===s.INT||_e===s.UNSIGNED_INT||j.gpuType===zl;if(j.isInterleavedBufferAttribute){const Se=j.data,Fe=Se.isInterleavedBuffer===!0?Se.stride:Se.itemSize,Pt=j.offset;if(Se.isInstancedInterleavedBuffer||Se.isInstancedBufferAttribute){for(let He=0;He<X.locationSize;He++)g(X.location+He,Se.meshPerAttribute);I.isInstancedMesh!==!0&&L._maxInstanceCount===void 0&&(L._maxInstanceCount=Se.meshPerAttribute*Se.count)}else for(let He=0;He<X.locationSize;He++)m(X.location+He);s.bindBuffer(s.ARRAY_BUFFER,$);for(let He=0;He<X.locationSize;He++)w(X.location+He,Ee/X.locationSize,_e,te,Fe*Ae,(Pt+Ee/X.locationSize*He)*Ae,Ue)}else{if(j.isInstancedBufferAttribute){for(let Se=0;Se<X.locationSize;Se++)g(X.location+Se,j.meshPerAttribute);I.isInstancedMesh!==!0&&L._maxInstanceCount===void 0&&(L._maxInstanceCount=j.meshPerAttribute*j.count)}else for(let Se=0;Se<X.locationSize;Se++)m(X.location+Se);s.bindBuffer(s.ARRAY_BUFFER,$);for(let Se=0;Se<X.locationSize;Se++)w(X.location+Se,Ee/X.locationSize,_e,te,Ee*Ae,Ee/X.locationSize*Se*Ae,Ue)}}else if(G!==void 0){const te=G[ie];if(te!==void 0)switch(te.length){case 2:s.vertexAttrib2fv(X.location,te);break;case 3:s.vertexAttrib3fv(X.location,te);break;case 4:s.vertexAttrib4fv(X.location,te);break;default:s.vertexAttrib1fv(X.location,te)}}}}_()}function E(){D();for(const I in n){const U=n[I];for(const H in U){const L=U[H];for(const B in L){const q=L[B];for(const G in q)h(q[G].object),delete q[G];delete L[B]}}delete n[I]}}function T(I){if(n[I.id]===void 0)return;const U=n[I.id];for(const H in U){const L=U[H];for(const B in L){const q=L[B];for(const G in q)h(q[G].object),delete q[G];delete L[B]}}delete n[I.id]}function x(I){for(const U in n){const H=n[U];for(const L in H){const B=H[L];if(B[I.id]===void 0)continue;const q=B[I.id];for(const G in q)h(q[G].object),delete q[G];delete B[I.id]}}}function b(I){for(const U in n){const H=n[U],L=I.isInstancedMesh===!0?I.id:0,B=H[L];if(B!==void 0){for(const q in B){const G=B[q];for(const ie in G)h(G[ie].object),delete G[ie];delete B[q]}delete H[L],Object.keys(H).length===0&&delete n[U]}}}function D(){R(),a=!0,r!==i&&(r=i,c(r.object))}function R(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:o,reset:D,resetDefaultState:R,dispose:E,releaseStatesOfGeometry:T,releaseStatesOfObject:b,releaseStatesOfProgram:x,initAttributes:v,enableAttribute:m,disableUnusedAttributes:_}}function Fg(s,e,t){let n;function i(l){n=l}function r(l,c){s.drawArrays(n,l,c),t.update(c,n,1)}function a(l,c,h){h!==0&&(s.drawArraysInstanced(n,l,c,h),t.update(c,n,h))}function o(l,c,h){if(h===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,l,0,c,0,h);let f=0;for(let u=0;u<h;u++)f+=c[u];t.update(f,n,1)}this.setMode=i,this.render=r,this.renderInstances=a,this.renderMultiDraw=o}function Og(s,e,t,n){let i;function r(){if(i!==void 0)return i;if(e.has("EXT_texture_filter_anisotropic")===!0){const x=e.get("EXT_texture_filter_anisotropic");i=s.getParameter(x.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function a(x){return!(x!==Vn&&n.convert(x)!==s.getParameter(s.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(x){const b=x===on&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(x!==bn&&x!==kn&&!b&&n.convert(x)!==s.getParameter(s.IMPLEMENTATION_COLOR_READ_TYPE))}function l(x){if(x==="highp"){if(s.getShaderPrecisionFormat(s.VERTEX_SHADER,s.HIGH_FLOAT).precision>0&&s.getShaderPrecisionFormat(s.FRAGMENT_SHADER,s.HIGH_FLOAT).precision>0)return"highp";x="mediump"}return x==="mediump"&&s.getShaderPrecisionFormat(s.VERTEX_SHADER,s.MEDIUM_FLOAT).precision>0&&s.getShaderPrecisionFormat(s.FRAGMENT_SHADER,s.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=t.precision!==void 0?t.precision:"highp";const h=l(c);h!==c&&(Ve("WebGLRenderer:",c,"not supported, using",h,"instead."),c=h);const d=t.reversedDepthBuffer===!0&&e.has("EXT_clip_control"),f=t.logarithmicDepthBuffer===!0&&d===!1;t.reversedDepthBuffer===!0&&d===!1&&Ve("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),t.logarithmicDepthBuffer===!0&&d===!0&&Ve("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");const u=s.getParameter(s.MAX_TEXTURE_IMAGE_UNITS),p=s.getParameter(s.MAX_VERTEX_TEXTURE_IMAGE_UNITS),v=s.getParameter(s.MAX_TEXTURE_SIZE),m=s.getParameter(s.MAX_CUBE_MAP_TEXTURE_SIZE),g=s.getParameter(s.MAX_VERTEX_ATTRIBS),_=s.getParameter(s.MAX_VERTEX_UNIFORM_VECTORS),w=s.getParameter(s.MAX_VARYING_VECTORS),y=s.getParameter(s.MAX_FRAGMENT_UNIFORM_VECTORS),E=s.getParameter(s.MAX_SAMPLES),T=s.getParameter(s.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:a,textureTypeReadable:o,precision:c,logarithmicDepthBuffer:f,reversedDepthBuffer:d,maxTextures:u,maxVertexTextures:p,maxTextureSize:v,maxCubemapSize:m,maxAttributes:g,maxVertexUniforms:_,maxVaryings:w,maxFragmentUniforms:y,maxSamples:E,samples:T}}function zg(s){const e=this;let t=null,n=0,i=!1,r=!1;const a=new si,o=new $e,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(d,f){const u=d.length!==0||f||n!==0||i;return i=f,n=d.length,u},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(d,f){t=h(d,f,0)},this.setState=function(d,f,u){const p=d.clippingPlanes,v=d.clipIntersection,m=d.clipShadows,g=s.get(d);if(!i||p===null||p.length===0||r&&!m)r?h(null):c();else{const _=r?0:n,w=_*4;let y=g.clippingState||null;l.value=y,y=h(p,f,w,u);for(let E=0;E!==w;++E)y[E]=t[E];g.clippingState=y,this.numIntersection=v?this.numPlanes:0,this.numPlanes+=_}};function c(){l.value!==t&&(l.value=t,l.needsUpdate=n>0),e.numPlanes=n,e.numIntersection=0}function h(d,f,u,p){const v=d!==null?d.length:0;let m=null;if(v!==0){if(m=l.value,p!==!0||m===null){const g=u+v*4,_=f.matrixWorldInverse;o.getNormalMatrix(_),(m===null||m.length<g)&&(m=new Float32Array(g));for(let w=0,y=u;w!==v;++w,y+=4)a.copy(d[w]).applyMatrix4(_,o),a.normal.toArray(m,y),m[y+3]=a.constant}l.value=m,l.needsUpdate=!0}return e.numPlanes=v,e.numIntersection=0,m}}class rc extends $t{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;const n={width:e,height:e,depth:1},i=[n,n,n,n,n,n];this.texture=new ku(i),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;const n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},i=new oe(5,5,5),r=new an({name:"CubemapFromEquirect",uniforms:vs(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:dn,blending:Ni});r.uniforms.tEquirect.value=t;const a=new ut(i,r),o=t.minFilter;return t.minFilter===Gn&&(t.minFilter=Yt),new vl(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,i=!0){const r=e.getRenderTarget();for(let a=0;a<6;a++)e.setRenderTarget(this,a),e.clear(t,n,i);e.setRenderTarget(r)}}const yh=256,Bg=3,Hg=20,td=256,nd=16,Gg=3,Vg=new C,Wg=new Re;class cr{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new vl(1,10,null),this._boxMesh=new ut(new oe(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,i=100,r={}){const{size:a=256,position:o=Vg}=r,l=this._renderer;this._setSize(a);const c=this._allocateTarget(),h=this._getSourceTarget(!0);t>0&&(h.texture.mipmapsAutoUpdate=!1);const d=l.autoClear,f=l.autoClearColor,u=l.autoClearDepth,p=l.autoClearStencil,v=e.background;l.autoClear=!0,l.autoClearColor=!0,l.autoClearDepth=!0,l.autoClearStencil=!0,v===null&&(e.background=l.getClearColor(Wg));const m=new vl(n,i,h);return m.position.copy(o),m.update(l,e),l.autoClear=d,l.autoClearColor=f,l.autoClearDepth=u,l.autoClearStencil=p,e.background=v,t>0&&(h.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=wh(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=bh(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(yh,Au(e))}_fromTexture(e,t){e.mapping===fs||e.mapping===js?this._setSize(e.image.length===0?yh:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);const n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){const e=this._cubeSize,t=Sh(e,!1,!1),n=Math.log2(e)-Bg;for(let i=0;i<=n;i++)t.texture.mipmaps.push({width:e>>i,height:e>>i});return t.texture.name="PMREM",t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){const t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=Sh(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){const i=this._boxMesh,r=this._cubeCamera;i.material=n,r.renderTarget=e,r.activeMipmapLevel=t;const a=e.width>>t;e.viewport.set(0,0,a,a),r.update(this._renderer,i),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===fs||e.mapping===js?(this._cubemapMaterial===null&&(this._cubemapMaterial=wh()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=bh()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(e){this._ggxMaterial===null&&(this._ggxMaterial=Xg(),this._integrationMaterial=qg());const t=this._cubeSize,n=e.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;const r=this._integrationMaterial.uniforms;r.envMap.value=this._sourceTarget.texture,r.sourceLod.value=Math.log2(t/nd);for(let a=0;a<=n;a++){const o=cr.lodToRoughness(a,n);if(a>n-Gg)r.roughness.value=o,this._renderCube(e,a,this._integrationMaterial);else{const l=o>0?Math.log2(t)+.5*Math.log2(6/(td*Math.pow(o,4)))+.5:0;i.roughness.value=o,i.lodBias.value=l,this._renderCube(e,a,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=Yg());const n=this._blurMaterial,i=n.uniforms,r=this._sourceTarget;i.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,i.envMap.value=r.texture,this._renderCube(e,0,n),i.envMap.value=e.texture,this._renderCube(r,0,n)}}function Sh(s,e,t){return new rc(s,{minFilter:Gn,generateMipmaps:e,type:on,colorSpace:ua,depthBuffer:t})}function mr(s,e,t){return new an({name:s,uniforms:e,vertexShader:tt.cube_vert,fragmentShader:t,side:dn,blending:Ni,depthTest:!1,depthWrite:!1})}function Xg(){return mr("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${td}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function qg(){return mr("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:nd}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function Yg(){return mr("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${Hg}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`)}function bh(){return mr("PMREMEquirectangularToCubemap",{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function wh(){return mr("PMREMCubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function $g(s){let e=new WeakMap,t=new WeakMap,n=null;function i(f,u=!1){return f==null?null:u?a(f):r(f)}function r(f){if(f&&f.isTexture){const u=f.mapping;if(u===Fa||u===Oa)if(e.has(f)){const p=e.get(f).texture;return o(p,f.mapping)}else{const p=f.image;if(p&&p.height>0){const v=new rc(p.height);return v.fromEquirectangularTexture(s,f),e.set(f,v),f.addEventListener("dispose",c),o(v.texture,f.mapping)}else return null}}return f}function a(f){if(f&&f.isTexture&&f.isPMREMTexture!==!0){const u=f.mapping,p=u===Fa||u===Oa,v=u===fs||u===js;if(p||v){let m=t.get(f);const g=m!==void 0?m.texture.pmremVersion:0;if(f.isRenderTargetTexture&&f.pmremVersion!==g)return n===null&&(n=new cr(s)),m=p?n.fromEquirectangular(f,m):n.fromCubemap(f,m),m.texture.pmremVersion=f.pmremVersion,t.set(f,m),m.texture;if(m!==void 0)return m.texture;{const _=f.image;return p&&_&&_.height>0||v&&_&&l(_)?(n===null&&(n=new cr(s)),m=p?n.fromEquirectangular(f):n.fromCubemap(f),m.texture.pmremVersion=f.pmremVersion,t.set(f,m),f.addEventListener("dispose",h),m.texture):null}}}return f}function o(f,u){return u===Fa?f.mapping=fs:u===Oa&&(f.mapping=js),f}function l(f){let u=0;const p=6;for(let v=0;v<p;v++)f[v]!==void 0&&u++;return u===p}function c(f){const u=f.target;u.removeEventListener("dispose",c);const p=e.get(u);p!==void 0&&(e.delete(u),p.dispose())}function h(f){const u=f.target;u.removeEventListener("dispose",h);const p=t.get(u);p!==void 0&&(t.delete(u),p.dispose())}function d(){e=new WeakMap,t=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:i,dispose:d}}function Zg(s){const e={};function t(n){if(e[n]!==void 0)return e[n];const i=s.getExtension(n);return e[n]=i,i}return{has:function(n){return t(n)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(n){const i=t(n);return i===null&&sa("WebGLRenderer: "+n+" extension not supported."),i}}}function Kg(s,e,t,n){const i={},r=new WeakMap,a=new FinalizationRegistry(p=>delete i[p]);function o(p){l(p.target)}function l(p){p.index!==null&&e.remove(p.index);for(const m in p.attributes)e.remove(p.attributes[m]);p.removeEventListener("dispose",o),delete i[p.id],a.unregister(p);const v=r.get(p);v&&(e.remove(v),r.delete(p)),n.releaseStatesOfGeometry(p),p.isInstancedBufferGeometry===!0&&delete p._maxInstanceCount,t.memory.geometries--}function c(p,v){return i[v.id]!==void 0||(v.addEventListener("dispose",o),i[v.id]=new WeakRef(v),a.register(v,v.id,v),t.memory.geometries++),v}function h(p){const v=p.attributes;for(const m in v)e.update(v[m],s.ARRAY_BUFFER)}function d(p){const v=p.index,m=p.attributes.position;let g=0;if(m===void 0)return;const _=v!==null?v.array.length:m.array.length/3-1,w=m.count>=65535?Lu:Pu,y=new w(Math.ceil(_/3)*6,1),E=y.array;if(v!==null){const x=v.array;g=v.version;for(let b=0,D=0;b<_;b+=3){const R=x[b+0],I=x[b+1],U=x[b+2];E[D++]=R,E[D++]=I,E[D++]=I,E[D++]=U,E[D++]=U,E[D++]=R}}else{g=m.version;for(let x=0,b=0;x<_;x+=3){const D=x+0,R=x+1,I=x+2;E[b++]=D,E[b++]=R,E[b++]=R,E[b++]=I,E[b++]=I,E[b++]=D}}y.version=g;const T=r.get(p);T&&e.remove(T),r.set(p,y)}function f(p){const v=r.get(p);if(v){const m=p.index;m!==null&&v.version<m.version&&d(p)}else d(p);return r.get(p)}function u(){for(const p in i){const v=i[p].deref();v!==void 0&&l(v)}}return{get:c,update:h,getWireframeAttribute:f,dispose:u}}function Jg(s,e,t){let n;function i(d){n=d}let r,a;function o(d){r=d.type,a=d.bytesPerElement}function l(d,f){s.drawElements(n,f,r,d*a),t.update(f,n,1)}function c(d,f,u){u!==0&&(s.drawElementsInstanced(n,f,r,d*a,u),t.update(f,n,u))}function h(d,f,u){if(u===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,f,0,r,d,0,u);let v=0;for(let m=0;m<u;m++)v+=f[m];t.update(v,n,1)}this.setMode=i,this.setIndex=o,this.render=l,this.renderInstances=c,this.renderMultiDraw=h}function Qg(s){const e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,a,o){switch(t.calls++,a){case s.TRIANGLES:t.triangles+=o*(r/3);break;case s.LINES:t.lines+=o*(r/2);break;case s.LINE_STRIP:t.lines+=o*(r-1);break;case s.LINE_LOOP:t.lines+=o*r;break;case s.POINTS:t.points+=o*r;break;default:ft("WebGLInfo: Unknown draw mode:",a);break}}function i(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:i,update:n}}function jg(s,e,t){const n=new WeakMap,i=new Lt;function r(a,o,l){const c=a.morphTargetInfluences,h=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,d=h!==void 0?h.length:0;let f=n.get(o);if(f===void 0||f.count!==d){let D=function(){x.dispose(),n.delete(o),o.removeEventListener("dispose",D)};f!==void 0&&f.texture.dispose();const u=o.morphAttributes.position!==void 0,p=o.morphAttributes.normal!==void 0,v=o.morphAttributes.color!==void 0,m=o.morphAttributes.position||[],g=o.morphAttributes.normal||[],_=o.morphAttributes.color||[];let w=0;u===!0&&(w=1),p===!0&&(w=2),v===!0&&(w=3);let y=o.attributes.position.count*w,E=1;y>e.maxTextureSize&&(E=Math.ceil(y/e.maxTextureSize),y=e.maxTextureSize);const T=new Float32Array(y*E*4*d),x=new Ru(T,y,E,d);x.type=kn,x.needsUpdate=!0;const b=w*4;for(let R=0;R<d;R++){const I=m[R],U=g[R],H=_[R],L=y*E*4*R;for(let B=0;B<I.count;B++){const q=B*b;u===!0&&(i.fromBufferAttribute(I,B),T[L+q+0]=i.x,T[L+q+1]=i.y,T[L+q+2]=i.z,T[L+q+3]=0),p===!0&&(i.fromBufferAttribute(U,B),T[L+q+4]=i.x,T[L+q+5]=i.y,T[L+q+6]=i.z,T[L+q+7]=0),v===!0&&(i.fromBufferAttribute(H,B),T[L+q+8]=i.x,T[L+q+9]=i.y,T[L+q+10]=i.z,T[L+q+11]=H.itemSize===4?i.w:1)}}f={count:d,texture:x,size:new ne(y,E)},n.set(o,f),o.addEventListener("dispose",D)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)l.getUniforms().setValue(s,"morphTexture",a.morphTexture,t);else{let u=0;for(let v=0;v<c.length;v++)u+=c[v];const p=o.morphTargetsRelative?1:1-u;l.getUniforms().setValue(s,"morphTargetBaseInfluence",p),l.getUniforms().setValue(s,"morphTargetInfluences",c)}l.getUniforms().setValue(s,"morphTargetsTexture",f.texture,t),l.getUniforms().setValue(s,"morphTargetsTextureSize",f.size)}return{update:r}}function ex(s,e,t,n,i){let r=new WeakMap;function a(c){const h=i.render.frame,d=c.geometry,f=e.get(c,d);if(r.get(f)!==h&&(e.update(f),r.set(f,h)),c.isInstancedMesh&&(c.hasEventListener("dispose",l)===!1&&c.addEventListener("dispose",l),r.get(c)!==h&&(t.update(c.instanceMatrix,s.ARRAY_BUFFER),c.instanceColor!==null&&t.update(c.instanceColor,s.ARRAY_BUFFER),r.set(c,h))),c.isSkinnedMesh){const u=c.skeleton;r.get(u)!==h&&(u.update(),r.set(u,h))}return f}function o(){r=new WeakMap}function l(c){const h=c.target;h.removeEventListener("dispose",l),n.releaseStatesOfObject(h),t.remove(h.instanceMatrix),h.instanceColor!==null&&t.remove(h.instanceColor)}return{update:a,dispose:o}}const tx={[Il]:"LINEAR_TONE_MAPPING",[Nl]:"REINHARD_TONE_MAPPING",[kl]:"CINEON_TONE_MAPPING",[Ta]:"ACES_FILMIC_TONE_MAPPING",[Fl]:"AGX_TONE_MAPPING",[Ol]:"NEUTRAL_TONE_MAPPING",[Ul]:"CUSTOM_TONE_MAPPING"};function nx(s,e,t,n,i,r){const a=new $t(e,t,{type:s,depthBuffer:i,stencilBuffer:r,samples:n?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1});let o=null,l=null,c=null;const h=new zt;h.setAttribute("position",new vt([-1,3,0,-1,-1,0,3,-1,0],3)),h.setAttribute("uv",new vt([0,2,0,0,2,0],2));const d=new $u({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),f=new ut(h,d),u=new Ca(-1,1,1,-1,0,1);let p=null,v=null,m=!1,g,_=null,w=[],y=!1;this.setSize=function(E,T){a.setSize(E,T),o!==null&&o.setSize(E,T),l!==null&&l.setSize(E,T);for(let x=0;x<w.length;x++){const b=w[x];b.setSize&&b.setSize(E,T)}},this.setEffects=function(E){w=E,y=w.length>0&&w[0].isRenderPass===!0;const T=a.width,x=a.height;w.length>0&&o===null&&(o=new $t(T,x,{type:on,depthBuffer:!1,stencilBuffer:!1}),l=new $t(T,x,{type:on,depthBuffer:!1,stencilBuffer:!1}));const b=i===!0&&w.some(D=>D.needsDepthTexture===!0);b!==(a.depthTexture!==null)&&(b===!0&&c===null&&(c=new ms(T,x),r===!0&&(c.format=_i,c.type=ps)),a.dispose(),a.depthTexture=b?c:null,a.resolveDepthBuffer=b,a.storeMultisampledDepthBuffer=b);for(let D=0;D<w.length;D++){const R=w[D];R.setSize&&R.setSize(T,x),b&&R.needsDepthTexture===!0&&R.setDepthTexture&&R.setDepthTexture(c)}},this.begin=function(E,T){if(m||E.toneMapping===Xn&&w.length===0)return!1;if(_=T,T!==null){const x=T.width,b=T.height;(a.width!==x||a.height!==b)&&this.setSize(x,b)}return y===!1&&E.setRenderTarget(a),g=E.toneMapping,E.toneMapping=Xn,!0},this.hasRenderPass=function(){return y},this.end=function(E,T){E.toneMapping=g,m=!0;let x=a,b=o;for(let D=0;D<w.length;D++){const R=w[D];R.enabled!==!1&&(R.render(E,b,x,T),R.needsSwap!==!1&&(x=b,b=b===o?l:o))}if(p!==E.outputColorSpace||v!==E.toneMapping){p=E.outputColorSpace,v=E.toneMapping,d.defines={},ht.getTransfer(p)===yt&&(d.defines.SRGB_TRANSFER="");const D=tx[v];D&&(d.defines[D]=""),d.needsUpdate=!0}d.uniforms.tDiffuse.value=x.texture,E.setRenderTarget(_),E.render(f,u),_=null,m=!1},this.isCompositing=function(){return m},this.dispose=function(){a.dispose(),o!==null&&o.dispose(),l!==null&&l.dispose(),h.dispose(),d.dispose()}}const id=new ln,sd=new ms(1,1),rd=new Uu(1),ad=new Ru,od=new Gf,ld=new ku,Th=[],Eh=[],Ah=new Float32Array(16),Rh=new Float32Array(9),Ch=new Float32Array(4);function bs(s,e,t){const n=s[0];if(n<=0||n>0)return s;const i=e*t;let r=Th[i];if(r===void 0&&(r=new Float32Array(i),Th[i]=r),e!==0){n.toArray(r,0);for(let a=1,o=0;a!==e;++a)o+=t,s[a].toArray(r,o)}return r}function Gt(s,e){if(s.length!==e.length)return!1;for(let t=0,n=s.length;t<n;t++)if(s[t]!==e[t])return!1;return!0}function Vt(s,e){for(let t=0,n=e.length;t<n;t++)s[t]=e[t]}function Pa(s,e){let t=Eh[e];t===void 0&&(t=new Int32Array(e),Eh[e]=t);for(let n=0;n!==e;++n)t[n]=s.allocateTextureUnit();return t}function ix(s,e){const t=this.cache;t[0]!==e&&(s.uniform1f(this.addr,e),t[0]=e)}function sx(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(s.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Gt(t,e))return;s.uniform2fv(this.addr,e),Vt(t,e)}}function rx(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(s.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(s.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(Gt(t,e))return;s.uniform3fv(this.addr,e),Vt(t,e)}}function ax(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(s.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Gt(t,e))return;s.uniform4fv(this.addr,e),Vt(t,e)}}function ox(s,e){const t=this.cache,n=e.elements;if(n===void 0){if(Gt(t,e))return;s.uniformMatrix2fv(this.addr,!1,e),Vt(t,e)}else{if(Gt(t,n))return;Ch.set(n),s.uniformMatrix2fv(this.addr,!1,Ch),Vt(t,n)}}function lx(s,e){const t=this.cache,n=e.elements;if(n===void 0){if(Gt(t,e))return;s.uniformMatrix3fv(this.addr,!1,e),Vt(t,e)}else{if(Gt(t,n))return;Rh.set(n),s.uniformMatrix3fv(this.addr,!1,Rh),Vt(t,n)}}function cx(s,e){const t=this.cache,n=e.elements;if(n===void 0){if(Gt(t,e))return;s.uniformMatrix4fv(this.addr,!1,e),Vt(t,e)}else{if(Gt(t,n))return;Ah.set(n),s.uniformMatrix4fv(this.addr,!1,Ah),Vt(t,n)}}function hx(s,e){const t=this.cache;t[0]!==e&&(s.uniform1i(this.addr,e),t[0]=e)}function ux(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(s.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Gt(t,e))return;s.uniform2iv(this.addr,e),Vt(t,e)}}function dx(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(s.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Gt(t,e))return;s.uniform3iv(this.addr,e),Vt(t,e)}}function fx(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(s.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Gt(t,e))return;s.uniform4iv(this.addr,e),Vt(t,e)}}function px(s,e){const t=this.cache;t[0]!==e&&(s.uniform1ui(this.addr,e),t[0]=e)}function mx(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(s.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Gt(t,e))return;s.uniform2uiv(this.addr,e),Vt(t,e)}}function gx(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(s.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Gt(t,e))return;s.uniform3uiv(this.addr,e),Vt(t,e)}}function xx(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(s.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Gt(t,e))return;s.uniform4uiv(this.addr,e),Vt(t,e)}}function La(s){return s.version===0&&(s.compareFunction=wu,s.needsUpdate=!0),s}function vx(s,e,t){const n=this.cache,i=t.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i);let r;this.type===s.SAMPLER_2D_SHADOW?r=La(sd):r=id,t.setTexture2D(e||r,i)}function _x(s,e,t){const n=this.cache,i=t.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i),t.setTexture3D(e||od,i)}function Mx(s,e,t){const n=this.cache,i=t.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i);let r;this.type===s.SAMPLER_CUBE_SHADOW?r=La(rd):r=ld,t.setTextureCube(e||r,i)}function yx(s,e,t){const n=this.cache,i=t.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i),t.setTexture2DArray(e||ad,i)}function Sx(s){switch(s){case 5126:return ix;case 35664:return sx;case 35665:return rx;case 35666:return ax;case 35674:return ox;case 35675:return lx;case 35676:return cx;case 5124:case 35670:return hx;case 35667:case 35671:return ux;case 35668:case 35672:return dx;case 35669:case 35673:return fx;case 5125:return px;case 36294:return mx;case 36295:return gx;case 36296:return xx;case 35678:case 36198:case 36298:case 36306:case 35682:return vx;case 35679:case 36299:case 36307:return _x;case 35680:case 36300:case 36308:case 36293:return Mx;case 36289:case 36303:case 36311:case 36292:return yx}}function bx(s,e){s.uniform1fv(this.addr,e)}function wx(s,e){const t=bs(e,this.size,2);s.uniform2fv(this.addr,t)}function Tx(s,e){const t=bs(e,this.size,3);s.uniform3fv(this.addr,t)}function Ex(s,e){const t=bs(e,this.size,4);s.uniform4fv(this.addr,t)}function Ax(s,e){const t=bs(e,this.size,4);s.uniformMatrix2fv(this.addr,!1,t)}function Rx(s,e){const t=bs(e,this.size,9);s.uniformMatrix3fv(this.addr,!1,t)}function Cx(s,e){const t=bs(e,this.size,16);s.uniformMatrix4fv(this.addr,!1,t)}function Px(s,e){s.uniform1iv(this.addr,e)}function Lx(s,e){s.uniform2iv(this.addr,e)}function Dx(s,e){s.uniform3iv(this.addr,e)}function Ix(s,e){s.uniform4iv(this.addr,e)}function Nx(s,e){s.uniform1uiv(this.addr,e)}function kx(s,e){s.uniform2uiv(this.addr,e)}function Ux(s,e){s.uniform3uiv(this.addr,e)}function Fx(s,e){s.uniform4uiv(this.addr,e)}function Ox(s,e,t){const n=this.cache,i=e.length,r=Pa(t,i);Gt(n,r)||(s.uniform1iv(this.addr,r),Vt(n,r));let a;this.type===s.SAMPLER_2D_SHADOW?a=La(sd):a=id;for(let o=0;o!==i;++o)t.setTexture2D(e[o]||a,r[o])}function zx(s,e,t){const n=this.cache,i=e.length,r=Pa(t,i);Gt(n,r)||(s.uniform1iv(this.addr,r),Vt(n,r));for(let a=0;a!==i;++a)t.setTexture3D(e[a]||od,r[a])}function Bx(s,e,t){const n=this.cache,i=e.length,r=Pa(t,i);Gt(n,r)||(s.uniform1iv(this.addr,r),Vt(n,r));let a;this.type===s.SAMPLER_CUBE_SHADOW?a=La(rd):a=ld;for(let o=0;o!==i;++o)t.setTextureCube(e[o]||a,r[o])}function Hx(s,e,t){const n=this.cache,i=e.length,r=Pa(t,i);Gt(n,r)||(s.uniform1iv(this.addr,r),Vt(n,r));for(let a=0;a!==i;++a)t.setTexture2DArray(e[a]||ad,r[a])}function Gx(s){switch(s){case 5126:return bx;case 35664:return wx;case 35665:return Tx;case 35666:return Ex;case 35674:return Ax;case 35675:return Rx;case 35676:return Cx;case 5124:case 35670:return Px;case 35667:case 35671:return Lx;case 35668:case 35672:return Dx;case 35669:case 35673:return Ix;case 5125:return Nx;case 36294:return kx;case 36295:return Ux;case 36296:return Fx;case 35678:case 36198:case 36298:case 36306:case 35682:return Ox;case 35679:case 36299:case 36307:return zx;case 35680:case 36300:case 36308:case 36293:return Bx;case 36289:case 36303:case 36311:case 36292:return Hx}}class Vx{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=Sx(t.type)}}class Wx{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=Gx(t.type)}}class Xx{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){const i=this.seq;for(let r=0,a=i.length;r!==a;++r){const o=i[r];o.setValue(e,t[o.id],n)}}}const fo=/(\w+)(\])?(\[|\.)?/g;function Ph(s,e){s.seq.push(e),s.map[e.id]=e}function qx(s,e,t){const n=s.name,i=n.length;for(fo.lastIndex=0;;){const r=fo.exec(n),a=fo.lastIndex;let o=r[1];const l=r[2]==="]",c=r[3];if(l&&(o=o|0),c===void 0||c==="["&&a+2===i){Ph(t,c===void 0?new Vx(o,s,e):new Wx(o,s,e));break}else{let d=t.map[o];d===void 0&&(d=new Xx(o),Ph(t,d)),t=d}}}class ra{constructor(e,t){this.seq=[],this.map={};const n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let a=0;a<n;++a){const o=e.getActiveUniform(t,a),l=e.getUniformLocation(t,o.name);qx(o,l,this)}const i=[],r=[];for(const a of this.seq)a.type===e.SAMPLER_2D_SHADOW||a.type===e.SAMPLER_CUBE_SHADOW||a.type===e.SAMPLER_2D_ARRAY_SHADOW?i.push(a):r.push(a);i.length>0&&(this.seq=i.concat(r))}setValue(e,t,n,i){const r=this.map[t];r!==void 0&&r.setValue(e,n,i)}setOptional(e,t,n){const i=t[n];i!==void 0&&this.setValue(e,n,i)}static upload(e,t,n,i){for(let r=0,a=t.length;r!==a;++r){const o=t[r],l=n[o.id];l.needsUpdate!==!1&&o.setValue(e,l.value,i)}}static seqWithValue(e,t){const n=[];for(let i=0,r=e.length;i!==r;++i){const a=e[i];a.id in t&&n.push(a)}return n}}function Lh(s,e,t){const n=s.createShader(e);return s.shaderSource(n,t),s.compileShader(n),n}const Yx=37297;let $x=0;function Zx(s,e){const t=s.split(`
`),n=[],i=Math.max(e-6,0),r=Math.min(e+6,t.length);for(let a=i;a<r;a++){const o=a+1;n.push(`${o===e?">":" "} ${o}: ${t[a]}`)}return n.join(`
`)}const Dh=new $e;function Kx(s){ht._getMatrix(Dh,ht.workingColorSpace,s);const e=`mat3( ${Dh.elements.map(t=>t.toFixed(4))} )`;switch(ht.getTransfer(s)){case da:return[e,"LinearTransferOETF"];case yt:return[e,"sRGBTransferOETF"];default:return Ve("WebGLProgram: Unsupported color space: ",s),[e,"LinearTransferOETF"]}}function Ih(s,e,t){const n=s.getShaderParameter(e,s.COMPILE_STATUS),r=(s.getShaderInfoLog(e)||"").trim();if(n&&r==="")return"";const a=/ERROR: 0:(\d+)/.exec(r);if(a){const o=parseInt(a[1]);return t.toUpperCase()+`

`+r+`

`+Zx(s.getShaderSource(e),o)}else return r}function Jx(s,e){const t=Kx(e);return[`vec4 ${s}( vec4 value ) {`,`	return ${t[1]}( vec4( ${t[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}const Qx={[Il]:"Linear",[Nl]:"Reinhard",[kl]:"Cineon",[Ta]:"ACESFilmic",[Fl]:"AgX",[Ol]:"Neutral",[Ul]:"Custom"};function jx(s,e){const t=Qx[e];return t===void 0?(Ve("WebGLProgram: Unsupported toneMapping:",e),"vec3 "+s+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+s+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}const $r=new C;function ev(){ht.getLuminanceCoefficients($r);const s=$r.x.toFixed(4),e=$r.y.toFixed(4),t=$r.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${s}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function tv(s){return[s.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",s.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Ws).join(`
`)}function nv(s){const e=[];for(const t in s){const n=s[t];n!==!1&&e.push("#define "+t+" "+n)}return e.join(`
`)}function iv(s,e){const t={},n=s.getProgramParameter(e,s.ACTIVE_ATTRIBUTES);for(let i=0;i<n;i++){const r=s.getActiveAttrib(e,i),a=r.name;let o=1;r.type===s.FLOAT_MAT2&&(o=2),r.type===s.FLOAT_MAT3&&(o=3),r.type===s.FLOAT_MAT4&&(o=4),t[a]={type:r.type,location:s.getAttribLocation(e,a),locationSize:o}}return t}function Ws(s){return s!==""}function Nh(s,e){const t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return s.replace(/NUM_SUN_LIGHTS/g,e.numSunLights).replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,e.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,e.numLightProbeGrids)}function kh(s,e){return s.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}const sv=/^[ \t]*#include +<([\w\d./]+)>/gm;function Ml(s){return s.replace(sv,rv)}function rv(s,e){const t=tt[e];if(t===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+e+">");return Ml(t)}const av=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Uh(s){return s.replace(av,ov)}function ov(s,e,t,n){let i="";for(let r=parseInt(e);r<parseInt(t);r++)i+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return i}function Fh(s){let e=`precision ${s.precision} float;
	precision ${s.precision} int;
	precision ${s.precision} sampler2D;
	precision ${s.precision} samplerCube;
	precision ${s.precision} sampler3D;
	precision ${s.precision} sampler2DArray;
	precision ${s.precision} sampler2DShadow;
	precision ${s.precision} samplerCubeShadow;
	precision ${s.precision} sampler2DArrayShadow;
	precision ${s.precision} isampler2D;
	precision ${s.precision} isampler3D;
	precision ${s.precision} isamplerCube;
	precision ${s.precision} isampler2DArray;
	precision ${s.precision} usampler2D;
	precision ${s.precision} usampler3D;
	precision ${s.precision} usamplerCube;
	precision ${s.precision} usampler2DArray;
	`;return s.precision==="highp"?e+=`
#define HIGH_PRECISION`:s.precision==="mediump"?e+=`
#define MEDIUM_PRECISION`:s.precision==="lowp"&&(e+=`
#define LOW_PRECISION`),e}const lv={[qs]:"SHADOWMAP_TYPE_PCF",[Gs]:"SHADOWMAP_TYPE_VSM"};function cv(s){return lv[s.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}const hv={[js]:"ENVMAP_MODE_REFRACTION"};function uv(s){return s.envMap===!1?"ENVMAP_MODE_REFLECTION":hv[s.envMapMode]||"ENVMAP_MODE_REFLECTION"}const dv={[pu]:"ENVMAP_BLENDING_MULTIPLY",[of]:"ENVMAP_BLENDING_MIX",[lf]:"ENVMAP_BLENDING_ADD"};function fv(s){return s.envMap===!1?"ENVMAP_BLENDING_NONE":dv[s.combine]||"ENVMAP_BLENDING_NONE"}function pv(s,e,t,n){const i=s.getContext(),r=t.defines;let a=t.vertexShader,o=t.fragmentShader;const l=cv(t),c=t.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",h=uv(t),d=fv(t),f=tv(t),u=nv(r),p=i.createProgram();let v,m,g=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(v=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,u].filter(Ws).join(`
`),v.length>0&&(v+=`
`),m=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,u].filter(Ws).join(`
`),m.length>0&&(m+=`
`)):(v=[Fh(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,u,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+h:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+t.diffuseRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexNormals?"#define HAS_NORMAL":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Ws).join(`
`),m=[Fh(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,u,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+c:"",t.envMap?"#define "+h:"",t.envMap?"#define "+d:"",t.envMapPMREM?"#define ENVMAP_MAX_LOD "+t.envMapMaxLod+".0":"",t.envMapPMREM?"#define ENVMAP_SIZE "+t.envMapSize+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.retroreflection?"#define USE_RETROREFLECTION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor?"#define USE_COLOR":"",t.vertexAlphas||t.batchingColor?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==Xn?"#define TONE_MAPPING":"",t.toneMapping!==Xn?tt.tonemapping_pars_fragment:"",t.toneMapping!==Xn?jx("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",tt.colorspace_pars_fragment,Jx("linearToOutputTexel",t.outputColorSpace),ev(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(Ws).join(`
`)),a=Ml(a),a=Nh(a,t),a=kh(a,t),o=Ml(o),o=Nh(o,t),o=kh(o,t),a=Uh(a),o=Uh(o),t.isRawShaderMaterial!==!0&&(g=`#version 300 es
`,v=[f,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+v,m=["#define varying in",t.glslVersion===Nc?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===Nc?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+m);const _=g+v+a,w=g+m+o,y=Lh(i,i.VERTEX_SHADER,_),E=Lh(i,i.FRAGMENT_SHADER,w);i.attachShader(p,y),i.attachShader(p,E),t.index0AttributeName!==void 0?i.bindAttribLocation(p,0,t.index0AttributeName):t.hasPositionAttribute===!0&&i.bindAttribLocation(p,0,"position"),i.linkProgram(p);function T(R){if(s.debug.checkShaderErrors){const I=i.getProgramInfoLog(p)||"",U=i.getShaderInfoLog(y)||"",H=i.getShaderInfoLog(E)||"",L=I.trim(),B=U.trim(),q=H.trim();let G=!0,ie=!0;if(i.getProgramParameter(p,i.LINK_STATUS)===!1)if(G=!1,typeof s.debug.onShaderError=="function")s.debug.onShaderError(i,p,y,E);else{const X=Ih(i,y,"vertex"),j=Ih(i,E,"fragment");ft("WebGLProgram: Shader Error "+i.getError()+" - VALIDATE_STATUS "+i.getProgramParameter(p,i.VALIDATE_STATUS)+`

Material Name: `+R.name+`
Material Type: `+R.type+`

Program Info Log: `+L+`
`+X+`
`+j)}else L!==""?Ve("WebGLProgram: Program Info Log:",L):(B===""||q==="")&&(ie=!1);ie&&(R.diagnostics={runnable:G,programLog:L,vertexShader:{log:B,prefix:v},fragmentShader:{log:q,prefix:m}})}i.deleteShader(y),i.deleteShader(E),x=new ra(i,p),b=iv(i,p)}let x;this.getUniforms=function(){return x===void 0&&T(this),x};let b;this.getAttributes=function(){return b===void 0&&T(this),b};let D=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return D===!1&&(D=i.getProgramParameter(p,Yx)),D},this.destroy=function(){n.releaseStatesOfProgram(this),i.deleteProgram(p),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=$x++,this.cacheKey=e,this.usedTimes=1,this.program=p,this.vertexShader=y,this.fragmentShader=E,this}let mv=0;class gv{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){const i=this._getShaderCacheForMaterial(e);return i.has(t)===!1&&(i.add(t),t.usedTimes++),i.has(n)===!1&&(i.add(n),n.usedTimes++),this}remove(e){const t=this.materialCache.get(e);for(const n of t)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){const t=this.materialCache;let n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){const t=this.shaderCache;let n=t.get(e);return n===void 0&&(n=new xv(e),t.set(e,n)),n}}class xv{constructor(e){this.id=mv++,this.code=e,this.usedTimes=0}}function vv(s){return s===Fi||s===ca||s===ha}function _v(s,e,t,n,i,r){const a=new Kl,o=new gv,l=new Set,c=[],h=new Map,d=n.logarithmicDepthBuffer,f={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function u(x){return l.add(x),x===0?"uv":`uv${x}`}function p(x,b,D,R,I,U){const H=R.fog,L=I.geometry,B=x.isMeshStandardMaterial||x.isMeshLambertMaterial||x.isMeshPhongMaterial?R.environment:null,q=x.isMeshStandardMaterial||x.isMeshLambertMaterial&&!x.envMap||x.isMeshPhongMaterial&&!x.envMap,G=e.get(x.envMap||B,q),ie=f[x.type];let X=n.precision;x.precision!==null&&(X=n.getMaxPrecision(x.precision),X!==x.precision&&Ve("WebGLProgram.getParameters:",x.precision,"not supported, using",X,"instead."));const j=L.morphAttributes.position||L.morphAttributes.normal||L.morphAttributes.color,te=j!==void 0?j.length:0;let Ee=0;L.morphAttributes.position!==void 0&&(Ee=1),L.morphAttributes.normal!==void 0&&(Ee=2),L.morphAttributes.color!==void 0&&(Ee=3);let Be,$,_e,Ae;if(ie){const be=Hn[ie];Be=be.vertexShader,$=be.fragmentShader}else{Be=x.vertexShader,$=x.fragmentShader;const be=o.getVertexShaderStage(x),St=o.getFragmentShaderStage(x);o.update(x,be,St),_e=be.id,Ae=St.id}const Ue=s.getRenderTarget(),Se=s.state.buffers.depth.getReversed(),Fe=I.isInstancedMesh===!0,Pt=I.isBatchedMesh===!0,He=!!x.map,nt=!!x.matcap,rt=!!G,ee=rt&&G.isPMREMTexture===!0,ue=!!x.aoMap,le=!!x.lightMap,Te=!!x.bumpMap&&x.wireframe===!1,ve=!!x.normalMap,Je=!!x.displacementMap,Ie=!!x.emissiveMap,at=!!x.metalnessMap,ot=!!x.roughnessMap,_t=x.anisotropy>0,k=x.clearcoat>0,kt=x.diffuseRoughness>0,it=x.dispersion>0,Et=x.retroreflectivity>0,me=x.iridescence>0,Nt=x.sheen>0,Oe=x.transmission>0,We=_t&&!!x.anisotropyMap,A=k&&!!x.clearcoatMap,M=k&&!!x.clearcoatNormalMap,O=k&&!!x.clearcoatRoughnessMap,se=kt&&!!x.diffuseRoughnessMap,Q=me&&!!x.iridescenceMap,ce=me&&!!x.iridescenceThicknessMap,ge=Nt&&!!x.sheenColorMap,Z=Nt&&!!x.sheenRoughnessMap,K=!!x.specularMap,de=!!x.specularColorMap,P=!!x.specularIntensityMap,J=Oe&&!!x.transmissionMap,Y=Oe&&!!x.thicknessMap,fe=!!x.gradientMap,ae=!!x.alphaMap,he=x.alphaTest>0,Ne=!!x.alphaHash,et=!!x.extensions;let re=Xn;x.toneMapped&&(Ue===null||Ue.isXRRenderTarget===!0)&&(re=s.toneMapping);const ke=ee?G.isCompressedCubeTexture?G.image[0].mipmaps:G.mipmaps:null,je={shaderID:ie,shaderType:x.type,shaderName:x.name,vertexShader:Be,fragmentShader:$,defines:x.defines,customVertexShaderID:_e,customFragmentShaderID:Ae,isRawShaderMaterial:x.isRawShaderMaterial===!0,glslVersion:x.glslVersion,precision:X,batching:Pt,batchingColor:Pt&&I._colorsTexture!==null,instancing:Fe,instancingColor:Fe&&I.instanceColor!==null,instancingMorph:Fe&&I.morphTexture!==null,outputColorSpace:Ue===null?s.outputColorSpace:Ue.isXRRenderTarget===!0?Ue.texture.colorSpace:ht.workingColorSpace,alphaToCoverage:!!x.alphaToCoverage,map:He,matcap:nt,envMap:rt,envMapMode:rt&&G.mapping,envMapPMREM:ee,envMapMaxLod:ee?ke.length-1:null,envMapSize:ee?ke[0].width:null,aoMap:ue,lightMap:le,bumpMap:Te,normalMap:ve,displacementMap:Je,emissiveMap:Ie,normalMapObjectSpace:ve&&x.normalMapType===uf,normalMapTangentSpace:ve&&x.normalMapType===dl,packedNormalMap:ve&&x.normalMapType===dl&&vv(x.normalMap.format),metalnessMap:at,roughnessMap:ot,anisotropy:_t,anisotropyMap:We,clearcoat:k,clearcoatMap:A,clearcoatNormalMap:M,clearcoatRoughnessMap:O,diffuseRoughness:kt,diffuseRoughnessMap:se,dispersion:it,retroreflection:Et,iridescence:me,iridescenceMap:Q,iridescenceThicknessMap:ce,sheen:Nt,sheenColorMap:ge,sheenRoughnessMap:Z,specularMap:K,specularColorMap:de,specularIntensityMap:P,transmission:Oe,transmissionMap:J,thicknessMap:Y,gradientMap:fe,opaque:x.transparent===!1&&x.blending===Ys&&x.alphaToCoverage===!1,alphaMap:ae,alphaTest:he,alphaHash:Ne,combine:x.combine,mapUv:He&&u(x.map.channel),aoMapUv:ue&&u(x.aoMap.channel),lightMapUv:le&&u(x.lightMap.channel),bumpMapUv:Te&&u(x.bumpMap.channel),normalMapUv:ve&&u(x.normalMap.channel),displacementMapUv:Je&&u(x.displacementMap.channel),emissiveMapUv:Ie&&u(x.emissiveMap.channel),metalnessMapUv:at&&u(x.metalnessMap.channel),roughnessMapUv:ot&&u(x.roughnessMap.channel),anisotropyMapUv:We&&u(x.anisotropyMap.channel),clearcoatMapUv:A&&u(x.clearcoatMap.channel),clearcoatNormalMapUv:M&&u(x.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:O&&u(x.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:se&&u(x.diffuseRoughnessMap.channel),iridescenceMapUv:Q&&u(x.iridescenceMap.channel),iridescenceThicknessMapUv:ce&&u(x.iridescenceThicknessMap.channel),sheenColorMapUv:ge&&u(x.sheenColorMap.channel),sheenRoughnessMapUv:Z&&u(x.sheenRoughnessMap.channel),specularMapUv:K&&u(x.specularMap.channel),specularColorMapUv:de&&u(x.specularColorMap.channel),specularIntensityMapUv:P&&u(x.specularIntensityMap.channel),transmissionMapUv:J&&u(x.transmissionMap.channel),thicknessMapUv:Y&&u(x.thicknessMap.channel),alphaMapUv:ae&&u(x.alphaMap.channel),vertexTangents:!!L.attributes.tangent&&(ve||_t),vertexNormals:!!L.attributes.normal,vertexColors:x.vertexColors,vertexAlphas:x.vertexColors===!0&&!!L.attributes.color&&L.attributes.color.itemSize===4,pointsUvs:I.isPoints===!0&&!!L.attributes.uv&&(He||ae),fog:!!H,useFog:x.fog===!0,fogExp2:!!H&&H.isFogExp2,flatShading:x.wireframe===!1&&(x.flatShading===!0||L.attributes.normal===void 0&&ve===!1&&(x.isMeshLambertMaterial||x.isMeshPhongMaterial||x.isMeshStandardMaterial||x.isMeshPhysicalMaterial)),sizeAttenuation:x.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:Se,skinning:I.isSkinnedMesh===!0,hasPositionAttribute:L.attributes.position!==void 0,morphTargets:L.morphAttributes.position!==void 0,morphNormals:L.morphAttributes.normal!==void 0,morphColors:L.morphAttributes.color!==void 0,morphTargetsCount:te,morphTextureStride:Ee,numSunLights:b.sun.length,numDirLights:b.directional.length,numPointLights:b.point.length,numSpotLights:b.spot.length,numSpotLightMaps:b.spotLightMap.length,numRectAreaLights:b.rectArea.length,numHemiLights:b.hemi.length,numSunLightShadows:b.sunShadowMap.length,numDirLightShadows:b.directionalShadowMap.length,numPointLightShadows:b.pointShadowMap.length,numSpotLightShadows:b.spotShadowMap.length,numSpotLightShadowsWithMaps:b.numSpotLightShadowsWithMaps,numLightProbes:b.numLightProbes,numLightProbeGrids:U.filter(be=>be.texture!==null).length,numClippingPlanes:r.numPlanes,numClipIntersection:r.numIntersection,dithering:x.dithering,shadowMapEnabled:s.shadowMap.enabled&&D.length>0,shadowMapType:s.shadowMap.type,toneMapping:re,decodeVideoTexture:He&&x.map.isVideoTexture===!0&&ht.getTransfer(x.map.colorSpace)===yt,decodeVideoTextureEmissive:Ie&&x.emissiveMap.isVideoTexture===!0&&ht.getTransfer(x.emissiveMap.colorSpace)===yt,premultipliedAlpha:x.premultipliedAlpha,doubleSided:x.side===Nn,flipSided:x.side===dn,useDepthPacking:x.depthPacking>=0,depthPacking:x.depthPacking||0,index0AttributeName:x.index0AttributeName,extensionClipCullDistance:et&&x.extensions.clipCullDistance===!0&&t.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(et&&x.extensions.multiDraw===!0||Pt)&&t.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:t.has("KHR_parallel_shader_compile"),customProgramCacheKey:x.customProgramCacheKey()};return je.vertexUv1s=l.has(1),je.vertexUv2s=l.has(2),je.vertexUv3s=l.has(3),l.clear(),je}function v(x){const b=[];if(x.shaderID?b.push(x.shaderID):(b.push(x.customVertexShaderID),b.push(x.customFragmentShaderID)),x.defines!==void 0)for(const D in x.defines)b.push(D),b.push(x.defines[D]);return x.isRawShaderMaterial===!1&&(m(b,x),g(b,x),b.push(s.outputColorSpace)),b.push(x.customProgramCacheKey),b.join()}function m(x,b){x.push(b.precision),x.push(b.outputColorSpace),x.push(b.envMapMode),x.push(b.envMapPMREM),x.push(b.envMapMaxLod),x.push(b.envMapSize),x.push(b.mapUv),x.push(b.alphaMapUv),x.push(b.lightMapUv),x.push(b.aoMapUv),x.push(b.bumpMapUv),x.push(b.normalMapUv),x.push(b.displacementMapUv),x.push(b.emissiveMapUv),x.push(b.metalnessMapUv),x.push(b.roughnessMapUv),x.push(b.anisotropyMapUv),x.push(b.clearcoatMapUv),x.push(b.clearcoatNormalMapUv),x.push(b.clearcoatRoughnessMapUv),x.push(b.diffuseRoughnessMapUv),x.push(b.iridescenceMapUv),x.push(b.iridescenceThicknessMapUv),x.push(b.sheenColorMapUv),x.push(b.sheenRoughnessMapUv),x.push(b.specularMapUv),x.push(b.specularColorMapUv),x.push(b.specularIntensityMapUv),x.push(b.transmissionMapUv),x.push(b.thicknessMapUv),x.push(b.combine),x.push(b.fogExp2),x.push(b.sizeAttenuation),x.push(b.morphTargetsCount),x.push(b.numSunLights),x.push(b.numDirLights),x.push(b.numPointLights),x.push(b.numSpotLights),x.push(b.numSpotLightMaps),x.push(b.numHemiLights),x.push(b.numRectAreaLights),x.push(b.numSunLightShadows),x.push(b.numDirLightShadows),x.push(b.numPointLightShadows),x.push(b.numSpotLightShadows),x.push(b.numSpotLightShadowsWithMaps),x.push(b.numLightProbes),x.push(b.numLightProbeGrids),x.push(b.shadowMapType),x.push(b.toneMapping),x.push(b.numClippingPlanes),x.push(b.numClipIntersection),x.push(b.depthPacking)}function g(x,b){a.disableAll(),b.instancing&&a.enable(0),b.instancingColor&&a.enable(1),b.instancingMorph&&a.enable(2),b.matcap&&a.enable(3),b.envMap&&a.enable(4),b.normalMapObjectSpace&&a.enable(5),b.normalMapTangentSpace&&a.enable(6),b.clearcoat&&a.enable(7),b.iridescence&&a.enable(8),b.alphaTest&&a.enable(9),b.vertexColors&&a.enable(10),b.vertexAlphas&&a.enable(11),b.vertexUv1s&&a.enable(12),b.vertexUv2s&&a.enable(13),b.vertexUv3s&&a.enable(14),b.vertexTangents&&a.enable(15),b.anisotropy&&a.enable(16),b.alphaHash&&a.enable(17),b.batching&&a.enable(18),b.dispersion&&a.enable(19),b.retroreflection&&a.enable(24),b.diffuseRoughness&&a.enable(25),b.batchingColor&&a.enable(20),b.gradientMap&&a.enable(21),b.packedNormalMap&&a.enable(22),b.vertexNormals&&a.enable(23),x.push(a.mask),a.disableAll(),b.fog&&a.enable(0),b.useFog&&a.enable(1),b.flatShading&&a.enable(2),b.logarithmicDepthBuffer&&a.enable(3),b.reversedDepthBuffer&&a.enable(4),b.skinning&&a.enable(5),b.morphTargets&&a.enable(6),b.morphNormals&&a.enable(7),b.morphColors&&a.enable(8),b.premultipliedAlpha&&a.enable(9),b.shadowMapEnabled&&a.enable(10),b.doubleSided&&a.enable(11),b.flipSided&&a.enable(12),b.useDepthPacking&&a.enable(13),b.dithering&&a.enable(14),b.transmission&&a.enable(15),b.sheen&&a.enable(16),b.opaque&&a.enable(17),b.pointsUvs&&a.enable(18),b.decodeVideoTexture&&a.enable(19),b.decodeVideoTextureEmissive&&a.enable(20),b.alphaToCoverage&&a.enable(21),b.numLightProbeGrids>0&&a.enable(22),b.hasPositionAttribute&&a.enable(23),x.push(a.mask)}function _(x){const b=f[x.type];let D;if(b){const R=Hn[b];D=bi.clone(R.uniforms)}else D=x.uniforms;return D}function w(x,b){let D=h.get(b);return D!==void 0?++D.usedTimes:(D=new pv(s,b,x,i),c.push(D),h.set(b,D)),D}function y(x){if(--x.usedTimes===0){const b=c.indexOf(x);c[b]=c[c.length-1],c.pop(),h.delete(x.cacheKey),x.destroy()}}function E(x){o.remove(x)}function T(){o.dispose()}return{getParameters:p,getProgramCacheKey:v,getUniforms:_,acquireProgram:w,releaseProgram:y,releaseShaderCache:E,programs:c,dispose:T}}function Mv(){let s=new WeakMap;function e(a){return s.has(a)}function t(a){let o=s.get(a);return o===void 0&&(o={},s.set(a,o)),o}function n(a){s.delete(a)}function i(a,o,l){s.get(a)[o]=l}function r(){s=new WeakMap}return{has:e,get:t,remove:n,update:i,dispose:r}}function yv(s,e){return s.groupOrder!==e.groupOrder?s.groupOrder-e.groupOrder:s.renderOrder!==e.renderOrder?s.renderOrder-e.renderOrder:s.material.id!==e.material.id?s.material.id-e.material.id:s.materialVariant!==e.materialVariant?s.materialVariant-e.materialVariant:s.z!==e.z?s.z-e.z:s.id-e.id}function Oh(s,e){return s.groupOrder!==e.groupOrder?s.groupOrder-e.groupOrder:s.renderOrder!==e.renderOrder?s.renderOrder-e.renderOrder:s.z!==e.z?e.z-s.z:s.id-e.id}function zh(){const s=[];let e=0;const t=[],n=[],i=[];function r(){e=0,t.length=0,n.length=0,i.length=0}function a(f){let u=0;return f.isInstancedMesh&&(u+=2),f.isSkinnedMesh&&(u+=1),u}function o(f,u,p,v,m,g){let _=s[e];return _===void 0?(_={id:f.id,object:f,geometry:u,material:p,materialVariant:a(f),groupOrder:v,renderOrder:f.renderOrder,z:m,group:g},s[e]=_):(_.id=f.id,_.object=f,_.geometry=u,_.material=p,_.materialVariant=a(f),_.groupOrder=v,_.renderOrder=f.renderOrder,_.z=m,_.group=g),e++,_}function l(f,u,p,v,m,g,_){_.reversedDepth===!0&&(m=-m);const w=o(f,u,p,v,m,g);p.transmission>0?n.push(w):p.transparent===!0?i.push(w):t.push(w)}function c(f,u,p,v,m,g){const _=o(f,u,p,v,m,g);p.transmission>0?n.unshift(_):p.transparent===!0?i.unshift(_):t.unshift(_)}function h(f,u){t.length>1&&t.sort(f||yv),n.length>1&&n.sort(u||Oh),i.length>1&&i.sort(u||Oh)}function d(){for(let f=e,u=s.length;f<u;f++){const p=s[f];if(p.id===null)break;p.id=null,p.object=null,p.geometry=null,p.material=null,p.group=null}}return{opaque:t,transmissive:n,transparent:i,init:r,push:l,unshift:c,finish:d,sort:h}}function Sv(){let s=new WeakMap;function e(n,i){const r=s.get(n);let a;return r===void 0?(a=new zh,s.set(n,[a])):i>=r.length?(a=new zh,r.push(a)):a=r[i],a}function t(){s=new WeakMap}return{get:e,dispose:t}}function bv(){const s={};return{get:function(e){if(s[e.id]!==void 0)return s[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={direction:new C,color:new Re};break;case"SpotLight":t={position:new C,direction:new C,color:new Re,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new C,color:new Re,distance:0,decay:0};break;case"HemisphereLight":t={direction:new C,skyColor:new Re,groundColor:new Re};break;case"RectAreaLight":t={color:new Re,position:new C,halfWidth:new C,halfHeight:new C};break}return s[e.id]=t,t}}}function wv(){const s={};return{get:function(e){if(s[e.id]!==void 0)return s[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new ne};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new ne};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new ne,shadowCameraNear:1,shadowCameraFar:1e3};break}return s[e.id]=t,t}}}let Tv=0;function Ev(s,e){return(e.castShadow?2:0)-(s.castShadow?2:0)+(e.map?1:0)-(s.map?1:0)}function Av(s){const e=new bv,t=wv(),n={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)n.probe.push(new C);const i=new C,r=new dt,a=new dt;function o(c){let h=0,d=0,f=0;for(let U=0;U<9;U++)n.probe[U].set(0,0,0);let u=0,p=0,v=0,m=0,g=0,_=0,w=0,y=0,E=0,T=0,x=0,b=0,D=0,R=0;c.sort(Ev);for(let U=0,H=c.length;U<H;U++){const L=c[U],B=L.color,q=L.intensity,G=L.distance;let ie=null;if(L.shadow&&L.shadow.map&&(L.shadow.map.texture.format===Fi?ie=L.shadow.map.texture:ie=L.shadow.map.depthTexture||L.shadow.map.texture),L.isAmbientLight)h+=B.r*q,d+=B.g*q,f+=B.b*q;else if(L.isLightProbe){for(let X=0;X<9;X++)n.probe[X].addScaledVector(L.sh.coefficients[X],q);R++}else if(L.isSunLight){const X=e.get(L);if(X.color.copy(L.color).multiplyScalar(L.intensity),L.castShadow){const j=L.shadow,te=t.get(L);te.shadowIntensity=j.intensity,te.shadowBias=j.bias,te.shadowNormalBias=j.normalBias,te.shadowRadius=j.radius,te.shadowMapSize.copy(j.mapSize).multiply(j.getFrameExtents()),n.sunShadow[p]=te,n.sunShadowMap[p]=ie;const Ee=j.getViewportCount();for(let Be=0;Be<Ee;Be++)n.sunShadowMatrix[v+Be]=j.getMatrix(Be),n.sunShadowCascade[v+Be]=j._cascadeData[Be];v+=Ee,p++}n.sun[u]=X,u++}else if(L.isDirectionalLight){const X=e.get(L);if(X.color.copy(L.color).multiplyScalar(L.intensity),L.castShadow){const j=L.shadow,te=t.get(L);te.shadowIntensity=j.intensity,te.shadowBias=j.bias,te.shadowNormalBias=j.normalBias,te.shadowRadius=j.radius,te.shadowMapSize=j.mapSize,n.directionalShadow[m]=te,n.directionalShadowMap[m]=ie,n.directionalShadowMatrix[m]=L.shadow.matrix,E++}n.directional[m]=X,m++}else if(L.isSpotLight){const X=e.get(L);X.position.setFromMatrixPosition(L.matrixWorld),X.color.copy(B).multiplyScalar(q),X.distance=G,X.coneCos=Math.cos(L.angle),X.penumbraCos=Math.cos(L.angle*(1-L.penumbra)),X.decay=L.decay,n.spot[_]=X;const j=L.shadow;if(L.map&&(n.spotLightMap[b]=L.map,b++,j.updateMatrices(L),L.castShadow&&D++),n.spotLightMatrix[_]=j.matrix,L.castShadow){const te=t.get(L);te.shadowIntensity=j.intensity,te.shadowBias=j.bias,te.shadowNormalBias=j.normalBias,te.shadowRadius=j.radius,te.shadowMapSize=j.mapSize,n.spotShadow[_]=te,n.spotShadowMap[_]=ie,x++}_++}else if(L.isRectAreaLight){const X=e.get(L);X.color.copy(B).multiplyScalar(q),X.halfWidth.set(L.width*.5,0,0),X.halfHeight.set(0,L.height*.5,0),n.rectArea[w]=X,w++}else if(L.isPointLight){const X=e.get(L);if(X.color.copy(L.color).multiplyScalar(L.intensity),X.distance=L.distance,X.decay=L.decay,L.castShadow){const j=L.shadow,te=t.get(L);te.shadowIntensity=j.intensity,te.shadowBias=j.bias,te.shadowNormalBias=j.normalBias,te.shadowRadius=j.radius,te.shadowMapSize=j.mapSize,te.shadowCameraNear=j.camera.near,te.shadowCameraFar=j.camera.far,n.pointShadow[g]=te,n.pointShadowMap[g]=ie,n.pointShadowMatrix[g]=L.shadow.matrix,T++}n.point[g]=X,g++}else if(L.isHemisphereLight){const X=e.get(L);X.skyColor.copy(L.color).multiplyScalar(q),X.groundColor.copy(L.groundColor).multiplyScalar(q),n.hemi[y]=X,y++}}w>0&&(s.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=ye.LTC_FLOAT_1,n.rectAreaLTC2=ye.LTC_FLOAT_2):(n.rectAreaLTC1=ye.LTC_HALF_1,n.rectAreaLTC2=ye.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=d,n.ambient[2]=f;const I=n.hash;(I.sunLength!==u||I.directionalLength!==m||I.pointLength!==g||I.spotLength!==_||I.rectAreaLength!==w||I.hemiLength!==y||I.numSunShadows!==p||I.numDirectionalShadows!==E||I.numPointShadows!==T||I.numSpotShadows!==x||I.numSpotMaps!==b||I.numLightProbes!==R)&&(n.sun.length=u,n.directional.length=m,n.spot.length=_,n.rectArea.length=w,n.point.length=g,n.hemi.length=y,n.sunShadow.length=p,n.sunShadowMap.length=p,n.sunShadowMatrix.length=v,n.sunShadowCascade.length=v,n.directionalShadow.length=E,n.directionalShadowMap.length=E,n.directionalShadowMatrix.length=E,n.pointShadow.length=T,n.pointShadowMap.length=T,n.pointShadowMatrix.length=T,n.spotShadow.length=x,n.spotShadowMap.length=x,n.spotLightMatrix.length=x+b-D,n.spotLightMap.length=b,n.numSpotLightShadowsWithMaps=D,n.numLightProbes=R,I.sunLength=u,I.directionalLength=m,I.pointLength=g,I.spotLength=_,I.rectAreaLength=w,I.hemiLength=y,I.numSunShadows=p,I.numDirectionalShadows=E,I.numPointShadows=T,I.numSpotShadows=x,I.numSpotMaps=b,I.numLightProbes=R,n.version=Tv++)}function l(c,h){let d=0,f=0,u=0,p=0,v=0,m=0;const g=h.matrixWorldInverse;for(let _=0,w=c.length;_<w;_++){const y=c[_];if(y.isSunLight){const E=n.sun[d];E.direction.setFromMatrixPosition(y.matrixWorld),E.direction.transformDirection(g),d++}else if(y.isDirectionalLight){const E=n.directional[f];E.direction.setFromMatrixPosition(y.matrixWorld),i.setFromMatrixPosition(y.target.matrixWorld),E.direction.sub(i),E.direction.transformDirection(g),f++}else if(y.isSpotLight){const E=n.spot[p];E.position.setFromMatrixPosition(y.matrixWorld),E.position.applyMatrix4(g),E.direction.setFromMatrixPosition(y.matrixWorld),i.setFromMatrixPosition(y.target.matrixWorld),E.direction.sub(i),E.direction.transformDirection(g),p++}else if(y.isRectAreaLight){const E=n.rectArea[v];E.position.setFromMatrixPosition(y.matrixWorld),E.position.applyMatrix4(g),a.identity(),r.copy(y.matrixWorld),r.premultiply(g),a.extractRotation(r),E.halfWidth.set(y.width*.5,0,0),E.halfHeight.set(0,y.height*.5,0),E.halfWidth.applyMatrix4(a),E.halfHeight.applyMatrix4(a),v++}else if(y.isPointLight){const E=n.point[u];E.position.setFromMatrixPosition(y.matrixWorld),E.position.applyMatrix4(g),u++}else if(y.isHemisphereLight){const E=n.hemi[m];E.direction.setFromMatrixPosition(y.matrixWorld),E.direction.transformDirection(g),m++}}}return{setup:o,setupView:l,state:n}}function Bh(s){const e=new Av(s),t=[],n=[],i=[];function r(d){h.camera=d,t.length=0,n.length=0,i.length=0}function a(d){d.isLightProbeGrid?i.push(d):t.push(d)}function o(d){n.push(d)}function l(){e.setup(t),i.sort((d,f)=>d.priority-f.priority||d.id-f.id)}function c(d){e.setupView(t,d)}const h={lightsArray:t,shadowsArray:n,lightProbeGridArray:i,camera:null,lights:e,transmissionRenderTarget:{},textureUnits:0};return{init:r,state:h,setupLights:l,setupLightsView:c,pushLight:a,pushShadow:o}}function Rv(s){let e=new WeakMap;function t(i,r=0){const a=e.get(i);let o;return a===void 0?(o=new Bh(s),e.set(i,[o])):r>=a.length?(o=new Bh(s),a.push(o)):o=a[r],o}function n(){e=new WeakMap}return{get:t,dispose:n}}const Cv=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Pv=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,Lv=[new C(1,0,0),new C(-1,0,0),new C(0,1,0),new C(0,-1,0),new C(0,0,1),new C(0,0,-1)],Dv=[new C(0,-1,0),new C(0,-1,0),new C(0,0,1),new C(0,0,-1),new C(0,-1,0),new C(0,-1,0)],Hh=new dt,ks=new C,po=new C;function Iv(s,e,t){let n=new sr;const i=new ne,r=new ne,a=new Lt,o=new Xp,l=new qp,c={},h=t.maxTextureSize,d={[Ui]:dn,[dn]:Ui,[Nn]:Nn},f=new an({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new ne},radius:{value:4}},vertexShader:Cv,fragmentShader:Pv}),u=f.clone();u.defines.HORIZONTAL_PASS=1;const p=new zt;p.setAttribute("position",new gn(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const v=new ut(p,f),m=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=qs;let g=this.type;this.render=function(T,x,b){if(m.enabled===!1||m.autoUpdate===!1&&m.needsUpdate===!1||T.length===0)return;this.type===Hd&&(Ve("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=qs);const D=s.getRenderTarget(),R=s.getActiveCubeFace(),I=s.getActiveMipmapLevel(),U=s.state;U.setBlending(Ni),U.buffers.depth.getReversed()===!0?U.buffers.color.setClear(0,0,0,0):U.buffers.color.setClear(1,1,1,1),U.buffers.depth.setTest(!0),U.setScissorTest(!1);const H=g!==this.type;H&&x.traverse(function(L){L.material&&(Array.isArray(L.material)?L.material.forEach(B=>B.needsUpdate=!0):L.material.needsUpdate=!0)});for(let L=0,B=T.length;L<B;L++){const q=T[L],G=q.shadow;if(G===void 0){Ve("WebGLShadowMap:",q,"has no shadow.");continue}if(G.autoUpdate===!1&&G.needsUpdate===!1)continue;i.copy(G.mapSize);const ie=G.getFrameExtents();i.multiply(ie),r.copy(G.mapSize),(i.x>h||i.y>h)&&(i.x>h&&(r.x=Math.floor(h/ie.x),i.x=r.x*ie.x,G.mapSize.x=r.x),i.y>h&&(r.y=Math.floor(h/ie.y),i.y=r.y*ie.y,G.mapSize.y=r.y));const X=s.state.buffers.depth.getReversed();if(G.camera._reversedDepth=X,G.map===null||H===!0){if(G.map!==null&&(G.map.depthTexture!==null&&(G.map.depthTexture.dispose(),G.map.depthTexture=null),G.map.dispose()),this.type===Gs){if(q.isPointLight){Ve("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}G.map=new $t(i.x,i.y,{format:Fi,type:on,minFilter:Yt,magFilter:Yt,generateMipmaps:!1}),G.map.texture.name=q.name+".shadowMap",G.map.depthTexture=new ms(i.x,i.y,kn),G.map.depthTexture.name=q.name+".shadowMapDepth",G.map.depthTexture.format=Si,G.map.depthTexture.compareFunction=null,G.map.depthTexture.minFilter=Qt,G.map.depthTexture.magFilter=Qt}else q.isPointLight?(G.map=new rc(i.x),G.map.depthTexture=new Uu(i.x,Yn)):(G.map=new $t(i.x,i.y),G.map.depthTexture=new ms(i.x,i.y,Yn)),G.map.depthTexture.name=q.name+".shadowMap",G.map.depthTexture.format=Si,this.type===qs?(G.map.depthTexture.compareFunction=X?bu:Su,G.map.depthTexture.minFilter=Yt,G.map.depthTexture.magFilter=Yt):(G.map.depthTexture.compareFunction=null,G.map.depthTexture.minFilter=Qt,G.map.depthTexture.magFilter=Qt);G.camera.updateProjectionMatrix()}G.map.isWebGLCubeRenderTarget!==!0&&(G.map.width!==i.x||G.map.height!==i.y)&&G.map.setSize(i.x,i.y);const j=G.map.isWebGLCubeRenderTarget?6:G.getViewportCount();q.isPointLight!==!0&&G.updateMatrices(q,b);const te=(G.camera.layers.mask&4294967294)!==0?G.camera.layers:b.layers;for(let Ee=0;Ee<j;Ee++){const Be=G.getCamera(Ee);if(q.isPointLight){const $=G.camera,_e=G.matrix,Ae=q.distance||$.far;Ae!==$.far&&($.far=Ae,$.updateProjectionMatrix()),ks.setFromMatrixPosition(q.matrixWorld),$.position.copy(ks),po.copy($.position),po.add(Lv[Ee]),$.up.copy(Dv[Ee]),$.lookAt(po),$.updateMatrixWorld(),_e.makeTranslation(-ks.x,-ks.y,-ks.z),Hh.multiplyMatrices($.projectionMatrix,$.matrixWorldInverse),G._frustum.setFromProjectionMatrix(Hh,$.coordinateSystem,$.reversedDepth)}if(G.map.isWebGLCubeRenderTarget)s.setRenderTarget(G.map,Ee),s.clear();else{Ee===0&&(s.setRenderTarget(G.map),s.clear());const $=G.getViewport(Ee);a.set(r.x*$.x,r.y*$.y,r.x*$.z,r.y*$.w),U.viewport(a)}n=G.getFrustum(Ee),y(x,b,Be,q,te,this.type)}G.isPointLightShadow!==!0&&this.type===Gs&&_(G,b),G.needsUpdate=!1}g=this.type,m.needsUpdate=!1,s.setRenderTarget(D,R,I)};function _(T,x){const b=e.update(v);f.defines.VSM_SAMPLES!==T.blurSamples&&(f.defines.VSM_SAMPLES=T.blurSamples,u.defines.VSM_SAMPLES=T.blurSamples,f.needsUpdate=!0,u.needsUpdate=!0),T.mapPass===null?T.mapPass=new $t(i.x,i.y,{format:Fi,type:on}):(T.mapPass.width!==T.map.width||T.mapPass.height!==T.map.height)&&T.mapPass.setSize(T.map.width,T.map.height),f.uniforms.shadow_pass.value=T.map.depthTexture,f.uniforms.resolution.value.set(T.map.width,T.map.height),f.uniforms.radius.value=T.radius,s.setRenderTarget(T.mapPass),s.clear(),s.renderBufferDirect(x,null,b,f,v,null),u.uniforms.shadow_pass.value=T.mapPass.texture,u.uniforms.resolution.value.set(T.map.width,T.map.height),u.uniforms.radius.value=T.radius,s.setRenderTarget(T.map),s.clear(),s.renderBufferDirect(x,null,b,u,v,null)}function w(T,x,b,D){let R=null;const I=b.isPointLight===!0?T.customDistanceMaterial:T.customDepthMaterial;if(I!==void 0)R=I;else if(R=b.isPointLight===!0?l:o,s.localClippingEnabled&&x.clipShadows===!0&&Array.isArray(x.clippingPlanes)&&x.clippingPlanes.length!==0||x.displacementMap&&x.displacementScale!==0||x.alphaMap&&x.alphaTest>0||x.map&&x.alphaTest>0||x.alphaToCoverage===!0){const U=R.uuid,H=x.uuid;let L=c[U];L===void 0&&(L={},c[U]=L);let B=L[H];B===void 0&&(B=R.clone(),L[H]=B,x.addEventListener("dispose",E)),R=B}if(R.visible=x.visible,R.wireframe=x.wireframe,D===Gs?R.side=x.shadowSide!==null?x.shadowSide:x.side:R.side=x.shadowSide!==null?x.shadowSide:d[x.side],R.alphaMap=x.alphaMap,R.alphaTest=x.alphaToCoverage===!0?.5:x.alphaTest,R.map=x.map,R.clipShadows=x.clipShadows,R.clippingPlanes=x.clippingPlanes,R.clipIntersection=x.clipIntersection,R.displacementMap=x.displacementMap,R.displacementScale=x.displacementScale,R.displacementBias=x.displacementBias,R.wireframeLinewidth=x.wireframeLinewidth,R.linewidth=x.linewidth,b.isPointLight===!0&&R.isMeshDistanceMaterial===!0){const U=s.properties.get(R);U.light=b}return R}function y(T,x,b,D,R,I){if(T.visible===!1)return;if(T.layers.test(R)&&(T.isMesh||T.isLine||T.isPoints)&&(T.castShadow||T.receiveShadow&&I===Gs)&&(!T.frustumCulled||T.intersectsFrustum(n))){T.modelViewMatrix.multiplyMatrices(b.matrixWorldInverse,T.matrixWorld);const L=e.update(T),B=T.material;if(Array.isArray(B)){const q=L.groups;for(let G=0,ie=q.length;G<ie;G++){const X=q[G],j=B[X.materialIndex];if(j&&j.visible){const te=w(T,j,D,I);T.onBeforeShadow(s,T,x,b,L,te,X),s.renderBufferDirect(b,null,L,te,T,X),T.onAfterShadow(s,T,x,b,L,te,X)}}}else if(B.visible){const q=w(T,B,D,I);T.onBeforeShadow(s,T,x,b,L,q,null),s.renderBufferDirect(b,null,L,q,T,null),T.onAfterShadow(s,T,x,b,L,q,null)}}const H=T.children;for(let L=0,B=H.length;L<B;L++)y(H[L],x,b,D,R,I)}function E(T){T.target.removeEventListener("dispose",E);for(const b in c){const D=c[b],R=T.target.uuid;R in D&&(D[R].dispose(),delete D[R])}}}function Nv(s,e){function t(){let P=!1;const J=new Lt;let Y=null;const fe=new Lt(0,0,0,0);return{setMask:function(ae){Y!==ae&&!P&&(s.colorMask(ae,ae,ae,ae),Y=ae)},setLocked:function(ae){P=ae},setClear:function(ae,he,Ne,et,re){re===!0&&(ae*=et,he*=et,Ne*=et),J.set(ae,he,Ne,et),fe.equals(J)===!1&&(s.clearColor(ae,he,Ne,et),fe.copy(J))},reset:function(){P=!1,Y=null,fe.set(-1,0,0,0)}}}function n(){let P=!1,J=!1,Y=null,fe=null,ae=null;return{setReversed:function(he){if(J!==he){const Ne=e.get("EXT_clip_control");he?Ne.clipControlEXT(Ne.LOWER_LEFT_EXT,Ne.ZERO_TO_ONE_EXT):Ne.clipControlEXT(Ne.LOWER_LEFT_EXT,Ne.NEGATIVE_ONE_TO_ONE_EXT),J=he;const et=ae;ae=null,this.setClear(et)}},getReversed:function(){return J},setTest:function(he){he?Se(s.DEPTH_TEST):Fe(s.DEPTH_TEST)},setMask:function(he){Y!==he&&!P&&(s.depthMask(he),Y=he)},setFunc:function(he){if(J&&(he=yf[he]),fe!==he){switch(he){case Ro:s.depthFunc(s.NEVER);break;case Co:s.depthFunc(s.ALWAYS);break;case Po:s.depthFunc(s.LESS);break;case Qs:s.depthFunc(s.LEQUAL);break;case Lo:s.depthFunc(s.EQUAL);break;case Do:s.depthFunc(s.GEQUAL);break;case Io:s.depthFunc(s.GREATER);break;case No:s.depthFunc(s.NOTEQUAL);break;default:s.depthFunc(s.LEQUAL)}fe=he}},setLocked:function(he){P=he},setClear:function(he){ae!==he&&(ae=he,J&&(he=1-he),s.clearDepth(he))},reset:function(){P=!1,Y=null,fe=null,ae=null,J=!1}}}function i(){let P=!1,J=null,Y=null,fe=null,ae=null,he=null,Ne=null,et=null,re=null;return{setTest:function(ke){P||(ke?Se(s.STENCIL_TEST):Fe(s.STENCIL_TEST))},setMask:function(ke){J!==ke&&!P&&(s.stencilMask(ke),J=ke)},setFunc:function(ke,je,be){(Y!==ke||fe!==je||ae!==be)&&(s.stencilFunc(ke,je,be),Y=ke,fe=je,ae=be)},setOp:function(ke,je,be){(he!==ke||Ne!==je||et!==be)&&(s.stencilOp(ke,je,be),he=ke,Ne=je,et=be)},setLocked:function(ke){P=ke},setClear:function(ke){re!==ke&&(s.clearStencil(ke),re=ke)},reset:function(){P=!1,J=null,Y=null,fe=null,ae=null,he=null,Ne=null,et=null,re=null}}}const r=new t,a=new n,o=new i;let l={};const c=new WeakMap;let h={},d={},f={},u=new WeakMap,p=[],v=null,m=!1,g=null,_=null,w=null,y=null,E=null,T=null,x=null,b=new Re(0,0,0),D=0,R=!1,I=null,U=null,H=null,L=null,B=null;const q=s.getParameter(s.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let G=!1,ie=0;const X=s.getParameter(s.VERSION);X.indexOf("WebGL")!==-1?(ie=parseFloat(/^WebGL (\d)/.exec(X)[1]),G=ie>=1):X.indexOf("OpenGL ES")!==-1&&(ie=parseFloat(/^OpenGL ES (\d)/.exec(X)[1]),G=ie>=2);let j=null,te={};const Ee=s.getParameter(s.SCISSOR_BOX),Be=s.getParameter(s.VIEWPORT),$=new Lt().fromArray(Ee),_e=new Lt().fromArray(Be);function Ae(P,J,Y,fe){const ae=new Uint8Array(4),he=s.createTexture();s.bindTexture(P,he),s.texParameteri(P,s.TEXTURE_MIN_FILTER,s.NEAREST),s.texParameteri(P,s.TEXTURE_MAG_FILTER,s.NEAREST);for(let Ne=0;Ne<Y;Ne++)P===s.TEXTURE_3D||P===s.TEXTURE_2D_ARRAY?s.texImage3D(J,0,s.RGBA,1,1,fe,0,s.RGBA,s.UNSIGNED_BYTE,ae):s.texImage2D(J+Ne,0,s.RGBA,1,1,0,s.RGBA,s.UNSIGNED_BYTE,ae);return he}const Ue={};Ue[s.TEXTURE_2D]=Ae(s.TEXTURE_2D,s.TEXTURE_2D,1),Ue[s.TEXTURE_CUBE_MAP]=Ae(s.TEXTURE_CUBE_MAP,s.TEXTURE_CUBE_MAP_POSITIVE_X,6),Ue[s.TEXTURE_2D_ARRAY]=Ae(s.TEXTURE_2D_ARRAY,s.TEXTURE_2D_ARRAY,1,1),Ue[s.TEXTURE_3D]=Ae(s.TEXTURE_3D,s.TEXTURE_3D,1,1),r.setClear(0,0,0,1),a.setClear(1),o.setClear(0),Se(s.DEPTH_TEST),a.setFunc(Qs),Te(!1),ve(Lc),Se(s.CULL_FACE),ue(Ni);function Se(P){h[P]!==!0&&(s.enable(P),h[P]=!0)}function Fe(P){h[P]!==!1&&(s.disable(P),h[P]=!1)}function Pt(P,J){return f[P]!==J?(s.bindFramebuffer(P,J),f[P]=J,P===s.DRAW_FRAMEBUFFER&&(f[s.FRAMEBUFFER]=J),P===s.FRAMEBUFFER&&(f[s.DRAW_FRAMEBUFFER]=J),!0):!1}function He(P,J){let Y=p,fe=!1;if(P){Y=u.get(J),Y===void 0&&(Y=[],u.set(J,Y));const ae=P.textures;if(Y.length!==ae.length||Y[0]!==s.COLOR_ATTACHMENT0){for(let he=0,Ne=ae.length;he<Ne;he++)Y[he]=s.COLOR_ATTACHMENT0+he;Y.length=ae.length,fe=!0}}else Y[0]!==s.BACK&&(Y[0]=s.BACK,fe=!0);fe&&s.drawBuffers(Y)}function nt(P){return v!==P?(s.useProgram(P),v=P,!0):!1}const rt={[ls]:s.FUNC_ADD,[Vd]:s.FUNC_SUBTRACT,[Wd]:s.FUNC_REVERSE_SUBTRACT};rt[Xd]=s.MIN,rt[qd]=s.MAX;const ee={[Yd]:s.ZERO,[$d]:s.ONE,[Zd]:s.SRC_COLOR,[du]:s.SRC_ALPHA,[tf]:s.SRC_ALPHA_SATURATE,[jd]:s.DST_COLOR,[Jd]:s.DST_ALPHA,[Kd]:s.ONE_MINUS_SRC_COLOR,[fu]:s.ONE_MINUS_SRC_ALPHA,[ef]:s.ONE_MINUS_DST_COLOR,[Qd]:s.ONE_MINUS_DST_ALPHA,[nf]:s.CONSTANT_COLOR,[sf]:s.ONE_MINUS_CONSTANT_COLOR,[rf]:s.CONSTANT_ALPHA,[af]:s.ONE_MINUS_CONSTANT_ALPHA};function ue(P,J,Y,fe,ae,he,Ne,et,re,ke){if(P===Ni){m===!0&&(Fe(s.BLEND),m=!1);return}if(m===!1&&(Se(s.BLEND),m=!0),P!==Gd){if(P!==g||ke!==R){if((_!==ls||E!==ls)&&(s.blendEquation(s.FUNC_ADD),_=ls,E=ls),ke)switch(P){case Ys:s.blendFuncSeparate(s.ONE,s.ONE_MINUS_SRC_ALPHA,s.ONE,s.ONE_MINUS_SRC_ALPHA);break;case Ao:s.blendFunc(s.ONE,s.ONE);break;case Dc:s.blendFuncSeparate(s.ZERO,s.ONE_MINUS_SRC_COLOR,s.ZERO,s.ONE);break;case Ic:s.blendFuncSeparate(s.DST_COLOR,s.ONE_MINUS_SRC_ALPHA,s.ZERO,s.ONE);break;default:ft("WebGLState: Invalid blending: ",P);break}else switch(P){case Ys:s.blendFuncSeparate(s.SRC_ALPHA,s.ONE_MINUS_SRC_ALPHA,s.ONE,s.ONE_MINUS_SRC_ALPHA);break;case Ao:s.blendFuncSeparate(s.SRC_ALPHA,s.ONE,s.ONE,s.ONE);break;case Dc:ft("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case Ic:ft("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:ft("WebGLState: Invalid blending: ",P);break}w=null,y=null,T=null,x=null,b.set(0,0,0),D=0,g=P,R=ke}return}ae=ae||J,he=he||Y,Ne=Ne||fe,(J!==_||ae!==E)&&(s.blendEquationSeparate(rt[J],rt[ae]),_=J,E=ae),(Y!==w||fe!==y||he!==T||Ne!==x)&&(s.blendFuncSeparate(ee[Y],ee[fe],ee[he],ee[Ne]),w=Y,y=fe,T=he,x=Ne),(et.equals(b)===!1||re!==D)&&(s.blendColor(et.r,et.g,et.b,re),b.copy(et),D=re),g=P,R=!1}function le(P,J){P.side===Nn?Fe(s.CULL_FACE):Se(s.CULL_FACE);let Y=P.side===dn;J&&(Y=!Y),Te(Y),P.blending===Ys&&P.transparent===!1?ue(Ni):ue(P.blending,P.blendEquation,P.blendSrc,P.blendDst,P.blendEquationAlpha,P.blendSrcAlpha,P.blendDstAlpha,P.blendColor,P.blendAlpha,P.premultipliedAlpha),a.setFunc(P.depthFunc),a.setTest(P.depthTest),a.setMask(P.depthWrite),r.setMask(P.colorWrite);const fe=P.stencilWrite;o.setTest(fe),fe&&(o.setMask(P.stencilWriteMask),o.setFunc(P.stencilFunc,P.stencilRef,P.stencilFuncMask),o.setOp(P.stencilFail,P.stencilZFail,P.stencilZPass)),Ie(P.polygonOffset,P.polygonOffsetFactor,P.polygonOffsetUnits),P.alphaToCoverage===!0?Se(s.SAMPLE_ALPHA_TO_COVERAGE):Fe(s.SAMPLE_ALPHA_TO_COVERAGE)}function Te(P){I!==P&&(P?s.frontFace(s.CW):s.frontFace(s.CCW),I=P)}function ve(P){P!==zd?(Se(s.CULL_FACE),P!==U&&(P===Lc?s.cullFace(s.BACK):P===Bd?s.cullFace(s.FRONT):s.cullFace(s.FRONT_AND_BACK))):Fe(s.CULL_FACE),U=P}function Je(P){P!==H&&(G&&s.lineWidth(P),H=P)}function Ie(P,J,Y){P?(Se(s.POLYGON_OFFSET_FILL),(L!==J||B!==Y)&&(L=J,B=Y,a.getReversed()&&(J=-J,Y=-Y),s.polygonOffset(J,Y))):Fe(s.POLYGON_OFFSET_FILL)}function at(P){P?Se(s.SCISSOR_TEST):Fe(s.SCISSOR_TEST)}function ot(P){P===void 0&&(P=s.TEXTURE0+q-1),j!==P&&(s.activeTexture(P),j=P)}function _t(P,J,Y){Y===void 0&&(j===null?Y=s.TEXTURE0+q-1:Y=j);let fe=te[Y];fe===void 0&&(fe={type:void 0,texture:void 0},te[Y]=fe),(fe.type!==P||fe.texture!==J)&&(j!==Y&&(s.activeTexture(Y),j=Y),s.bindTexture(P,J||Ue[P]),fe.type=P,fe.texture=J)}function k(){const P=te[j];P!==void 0&&P.type!==void 0&&(s.bindTexture(P.type,null),P.type=void 0,P.texture=void 0)}function kt(){try{s.compressedTexImage2D(...arguments)}catch(P){ft("WebGLState:",P)}}function it(){try{s.compressedTexImage3D(...arguments)}catch(P){ft("WebGLState:",P)}}function Et(){try{s.texSubImage2D(...arguments)}catch(P){ft("WebGLState:",P)}}function me(){try{s.texSubImage3D(...arguments)}catch(P){ft("WebGLState:",P)}}function Nt(){try{s.compressedTexSubImage2D(...arguments)}catch(P){ft("WebGLState:",P)}}function Oe(){try{s.compressedTexSubImage3D(...arguments)}catch(P){ft("WebGLState:",P)}}function We(){try{s.texStorage2D(...arguments)}catch(P){ft("WebGLState:",P)}}function A(){try{s.texStorage3D(...arguments)}catch(P){ft("WebGLState:",P)}}function M(){try{s.texImage2D(...arguments)}catch(P){ft("WebGLState:",P)}}function O(){try{s.texImage3D(...arguments)}catch(P){ft("WebGLState:",P)}}function se(P){return d[P]!==void 0?d[P]:s.getParameter(P)}function Q(P,J){d[P]!==J&&(s.pixelStorei(P,J),d[P]=J)}function ce(P){$.equals(P)===!1&&(s.scissor(P.x,P.y,P.z,P.w),$.copy(P))}function ge(P){_e.equals(P)===!1&&(s.viewport(P.x,P.y,P.z,P.w),_e.copy(P))}function Z(P,J){let Y=c.get(J);Y===void 0&&(Y=new WeakMap,c.set(J,Y));let fe=Y.get(P);fe===void 0&&(fe=s.getUniformBlockIndex(J,P.name),s.uniformBlockBinding(J,fe,fe),Y.set(P,fe))}function K(P,J,Y){const ae=c.get(J).get(P);l[ae]!==Y&&(s.bindBufferBase(s.UNIFORM_BUFFER,ae,Y),l[ae]=Y)}function de(){s.disable(s.BLEND),s.disable(s.CULL_FACE),s.disable(s.DEPTH_TEST),s.disable(s.POLYGON_OFFSET_FILL),s.disable(s.SCISSOR_TEST),s.disable(s.STENCIL_TEST),s.disable(s.SAMPLE_ALPHA_TO_COVERAGE),s.blendEquation(s.FUNC_ADD),s.blendFunc(s.ONE,s.ZERO),s.blendFuncSeparate(s.ONE,s.ZERO,s.ONE,s.ZERO),s.blendColor(0,0,0,0),s.colorMask(!0,!0,!0,!0),s.clearColor(0,0,0,0),s.depthMask(!0),s.depthFunc(s.LESS),a.setReversed(!1),s.clearDepth(1),s.stencilMask(4294967295),s.stencilFunc(s.ALWAYS,0,4294967295),s.stencilOp(s.KEEP,s.KEEP,s.KEEP),s.clearStencil(0),s.cullFace(s.BACK),s.frontFace(s.CCW),s.polygonOffset(0,0),s.activeTexture(s.TEXTURE0),s.bindFramebuffer(s.FRAMEBUFFER,null),s.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),s.bindFramebuffer(s.READ_FRAMEBUFFER,null),s.useProgram(null),s.lineWidth(1),s.scissor(0,0,s.canvas.width,s.canvas.height),s.viewport(0,0,s.canvas.width,s.canvas.height),s.pixelStorei(s.PACK_ALIGNMENT,4),s.pixelStorei(s.UNPACK_ALIGNMENT,4),s.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,!1),s.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),s.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,s.BROWSER_DEFAULT_WEBGL),s.pixelStorei(s.PACK_ROW_LENGTH,0),s.pixelStorei(s.PACK_SKIP_PIXELS,0),s.pixelStorei(s.PACK_SKIP_ROWS,0),s.pixelStorei(s.UNPACK_ROW_LENGTH,0),s.pixelStorei(s.UNPACK_IMAGE_HEIGHT,0),s.pixelStorei(s.UNPACK_SKIP_PIXELS,0),s.pixelStorei(s.UNPACK_SKIP_ROWS,0),s.pixelStorei(s.UNPACK_SKIP_IMAGES,0),h={},d={},j=null,te={},f={},l={},u=new WeakMap,p=[],v=null,m=!1,g=null,_=null,w=null,y=null,E=null,T=null,x=null,b=new Re(0,0,0),D=0,R=!1,I=null,U=null,H=null,L=null,B=null,$.set(0,0,s.canvas.width,s.canvas.height),_e.set(0,0,s.canvas.width,s.canvas.height),r.reset(),a.reset(),o.reset()}return{buffers:{color:r,depth:a,stencil:o},enable:Se,disable:Fe,bindFramebuffer:Pt,drawBuffers:He,useProgram:nt,setBlending:ue,setMaterial:le,setFlipSided:Te,setCullFace:ve,setLineWidth:Je,setPolygonOffset:Ie,setScissorTest:at,activeTexture:ot,bindTexture:_t,unbindTexture:k,compressedTexImage2D:kt,compressedTexImage3D:it,texImage2D:M,texImage3D:O,pixelStorei:Q,getParameter:se,updateUBOMapping:Z,uniformBlockBinding:K,texStorage2D:We,texStorage3D:A,texSubImage2D:Et,texSubImage3D:me,compressedTexSubImage2D:Nt,compressedTexSubImage3D:Oe,scissor:ce,viewport:ge,reset:de}}function kv(s,e,t,n,i,r,a){const o=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new ne,h=new WeakMap,d=new Set;let f;const u=new WeakMap,p=new Set,v=new FinalizationRegistry(A=>p.delete(A));let m=!1;try{m=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function g(A,M){return m?new OffscreenCanvas(A,M):fa("canvas")}function _(A,M,O){let se=1;const Q=We(A);if((Q.width>O||Q.height>O)&&(se=O/Math.max(Q.width,Q.height)),se<1)if(typeof HTMLImageElement<"u"&&A instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&A instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&A instanceof ImageBitmap||typeof VideoFrame<"u"&&A instanceof VideoFrame){const ce=Math.floor(se*Q.width),ge=Math.floor(se*Q.height);f===void 0&&(f=g(ce,ge));const Z=M?g(ce,ge):f;return Z.width=ce,Z.height=ge,Z.getContext("2d").drawImage(A,0,0,ce,ge),Ve("WebGLRenderer: Texture has been resized from ("+Q.width+"x"+Q.height+") to ("+ce+"x"+ge+")."),Z}else return"data"in A&&Ve("WebGLRenderer: Image in DataTexture is too big ("+Q.width+"x"+Q.height+")."),A;return A}function w(A){return A.generateMipmaps}function y(A){s.generateMipmap(A)}function E(A){return A.isWebGLCubeRenderTarget?s.TEXTURE_CUBE_MAP:A.isWebGL3DRenderTarget?s.TEXTURE_3D:A.isWebGLArrayRenderTarget||A.isCompressedArrayTexture?s.TEXTURE_2D_ARRAY:s.TEXTURE_2D}function T(A,M,O,se,Q,ce=!1){if(A!==null){if(s[A]!==void 0)return s[A];Ve("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+A+"'")}let ge;se&&(ge=e.get("EXT_texture_norm16"),ge||Ve("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let Z=M;if(M===s.RED&&(O===s.FLOAT&&(Z=s.R32F),O===s.HALF_FLOAT&&(Z=s.R16F),O===s.UNSIGNED_BYTE&&(Z=s.R8),O===s.UNSIGNED_SHORT&&ge&&(Z=ge.R16_EXT),O===s.SHORT&&ge&&(Z=ge.R16_SNORM_EXT)),M===s.RED_INTEGER&&(O===s.UNSIGNED_BYTE&&(Z=s.R8UI),O===s.UNSIGNED_SHORT&&(Z=s.R16UI),O===s.UNSIGNED_INT&&(Z=s.R32UI),O===s.BYTE&&(Z=s.R8I),O===s.SHORT&&(Z=s.R16I),O===s.INT&&(Z=s.R32I)),M===s.RG&&(O===s.FLOAT&&(Z=s.RG32F),O===s.HALF_FLOAT&&(Z=s.RG16F),O===s.UNSIGNED_BYTE&&(Z=s.RG8),O===s.UNSIGNED_SHORT&&ge&&(Z=ge.RG16_EXT),O===s.SHORT&&ge&&(Z=ge.RG16_SNORM_EXT)),M===s.RG_INTEGER&&(O===s.UNSIGNED_BYTE&&(Z=s.RG8UI),O===s.UNSIGNED_SHORT&&(Z=s.RG16UI),O===s.UNSIGNED_INT&&(Z=s.RG32UI),O===s.BYTE&&(Z=s.RG8I),O===s.SHORT&&(Z=s.RG16I),O===s.INT&&(Z=s.RG32I)),M===s.RGB_INTEGER&&(O===s.UNSIGNED_BYTE&&(Z=s.RGB8UI),O===s.UNSIGNED_SHORT&&(Z=s.RGB16UI),O===s.UNSIGNED_INT&&(Z=s.RGB32UI),O===s.BYTE&&(Z=s.RGB8I),O===s.SHORT&&(Z=s.RGB16I),O===s.INT&&(Z=s.RGB32I)),M===s.RGBA_INTEGER&&(O===s.UNSIGNED_BYTE&&(Z=s.RGBA8UI),O===s.UNSIGNED_SHORT&&(Z=s.RGBA16UI),O===s.UNSIGNED_INT&&(Z=s.RGBA32UI),O===s.BYTE&&(Z=s.RGBA8I),O===s.SHORT&&(Z=s.RGBA16I),O===s.INT&&(Z=s.RGBA32I)),M===s.RGB&&(O===s.UNSIGNED_SHORT&&ge&&(Z=ge.RGB16_EXT),O===s.SHORT&&ge&&(Z=ge.RGB16_SNORM_EXT),O===s.UNSIGNED_INT_5_9_9_9_REV&&(Z=s.RGB9_E5),O===s.UNSIGNED_INT_10F_11F_11F_REV&&(Z=s.R11F_G11F_B10F)),M===s.RGBA){const K=ce?da:ht.getTransfer(Q);O===s.FLOAT&&(Z=s.RGBA32F),O===s.HALF_FLOAT&&(Z=s.RGBA16F),O===s.UNSIGNED_BYTE&&(Z=K===yt?s.SRGB8_ALPHA8:s.RGBA8),O===s.UNSIGNED_SHORT&&ge&&(Z=ge.RGBA16_EXT),O===s.SHORT&&ge&&(Z=ge.RGBA16_SNORM_EXT),O===s.UNSIGNED_SHORT_4_4_4_4&&(Z=s.RGBA4),O===s.UNSIGNED_SHORT_5_5_5_1&&(Z=s.RGB5_A1)}return(Z===s.R16F||Z===s.R32F||Z===s.RG16F||Z===s.RG32F||Z===s.RGBA16F||Z===s.RGBA32F)&&e.get("EXT_color_buffer_float"),Z}function x(A,M){let O;return A?M===null||M===Yn||M===ps?O=s.DEPTH24_STENCIL8:M===kn?O=s.DEPTH32F_STENCIL8:M===tr&&(O=s.DEPTH24_STENCIL8,Ve("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):M===null||M===Yn||M===ps?O=s.DEPTH_COMPONENT24:M===kn?O=s.DEPTH_COMPONENT32F:M===tr&&(O=s.DEPTH_COMPONENT16),O}function b(A,M){return w(A)===!0||A.isFramebufferTexture&&A.minFilter!==Qt&&A.minFilter!==Yt?Math.log2(Math.max(M.width,M.height))+1:A.mipmaps.length>0?A.mipmaps.length:A.isCompressedTexture&&Array.isArray(A.image)?M.mipmaps.length:1}function D(A){const M=new WeakRef(A);n.get(A).__ref=M,p.add(M),v.register(A,M,M)}function R(A){const M=n.get(A).__ref;M!==void 0&&(p.delete(M),v.unregister(M))}function I(A){H(A.target)}function U(A){L(A.target)}function H(A){A.removeEventListener("dispose",I),R(A),q(A),A.isVideoTexture&&h.delete(A),A.isHTMLTexture&&d.delete(A)}function L(A){A.removeEventListener("dispose",U),R(A),ie(A)}function B(){for(const A of p){const M=A.deref();M!==void 0&&(M.isRenderTarget===!0?L(M):H(M))}p.clear(),d.clear()}function q(A){const M=n.get(A);if(M.__webglInit===void 0)return;const O=A.source,se=u.get(O);if(se){const Q=se[M.__cacheKey];Q.usedTimes--,Q.usedTimes===0&&G(A),Object.keys(se).length===0&&u.delete(O)}n.remove(A)}function G(A){const M=n.get(A);s.deleteTexture(M.__webglTexture);const O=A.source,se=u.get(O);delete se[M.__cacheKey],a.memory.textures--}function ie(A){const M=n.get(A);M.__depthDisposeCallback&&M.__depthDisposeCallback();const O=A.depthTexture;if(O&&O.renderTarget===A&&H(O),A.isWebGLCubeRenderTarget)for(let Q=0;Q<6;Q++){if(Array.isArray(M.__webglFramebuffer[Q]))for(let ce=0;ce<M.__webglFramebuffer[Q].length;ce++)s.deleteFramebuffer(M.__webglFramebuffer[Q][ce]);else s.deleteFramebuffer(M.__webglFramebuffer[Q]);M.__webglDepthbuffer&&s.deleteRenderbuffer(M.__webglDepthbuffer[Q])}else{if(Array.isArray(M.__webglFramebuffer))for(let Q=0;Q<M.__webglFramebuffer.length;Q++)s.deleteFramebuffer(M.__webglFramebuffer[Q]);else s.deleteFramebuffer(M.__webglFramebuffer);if(M.__webglDepthbuffer&&s.deleteRenderbuffer(M.__webglDepthbuffer),M.__webglMultisampledFramebuffer&&s.deleteFramebuffer(M.__webglMultisampledFramebuffer),M.__webglColorRenderbuffer)for(let Q=0;Q<M.__webglColorRenderbuffer.length;Q++)M.__webglColorRenderbuffer[Q]&&s.deleteRenderbuffer(M.__webglColorRenderbuffer[Q]);M.__webglDepthRenderbuffer&&s.deleteRenderbuffer(M.__webglDepthRenderbuffer)}const se=A.textures;for(let Q=0,ce=se.length;Q<ce;Q++){const ge=n.get(se[Q]);ge.__webglTexture&&(s.deleteTexture(ge.__webglTexture),a.memory.textures--),n.remove(se[Q])}n.remove(A)}let X=0;function j(){X=0}function te(){return X}function Ee(A){X=A}function Be(){const A=X;return A>=i.maxTextures&&Ve("WebGLTextures: Trying to use "+(A+1)+" texture units while this GPU supports only "+i.maxTextures),X+=1,A}function $(A){const M=[];return M.push(A.wrapS),M.push(A.wrapT),M.push(A.wrapR||0),M.push(A.magFilter),M.push(A.minFilter),M.push(A.anisotropy),M.push(A.internalFormat),M.push(A.format),M.push(A.type),M.push(A.generateMipmaps),M.push(A.mipmapsAutoUpdate),M.push(A.premultiplyAlpha),M.push(A.flipY),M.push(A.unpackAlignment),M.push(A.colorSpace),M.join()}function _e(A,M){const O=n.get(A);if(A.isVideoTexture&&Nt(A),A.isRenderTargetTexture===!1&&A.isExternalTexture!==!0&&A.version>0&&O.__version!==A.version){const se=A.image;if(se===null)Ve("WebGLRenderer: Texture marked for update but no image data found.");else if(se.complete===!1)Ve("WebGLRenderer: Texture marked for update but image is incomplete");else{le(O,A,M);return}}else A.isExternalTexture&&(O.__webglTexture=A.sourceTexture?A.sourceTexture:null);t.bindTexture(s.TEXTURE_2D,O.__webglTexture,s.TEXTURE0+M)}function Ae(A,M){const O=n.get(A);if(A.isRenderTargetTexture===!1&&A.version>0&&O.__version!==A.version){le(O,A,M);return}else A.isExternalTexture&&(O.__webglTexture=A.sourceTexture?A.sourceTexture:null);t.bindTexture(s.TEXTURE_2D_ARRAY,O.__webglTexture,s.TEXTURE0+M)}function Ue(A,M){const O=n.get(A);if(A.isRenderTargetTexture===!1&&A.version>0&&O.__version!==A.version){le(O,A,M);return}t.bindTexture(s.TEXTURE_3D,O.__webglTexture,s.TEXTURE0+M)}function Se(A,M){const O=n.get(A);if(A.version>0&&O.__version!==A.version){Te(O,A,M);return}t.bindTexture(s.TEXTURE_CUBE_MAP,O.__webglTexture,s.TEXTURE0+M)}const Fe={[er]:s.REPEAT,[ri]:s.CLAMP_TO_EDGE,[ko]:s.MIRRORED_REPEAT},Pt={[Qt]:s.NEAREST,[cf]:s.NEAREST_MIPMAP_NEAREST,[_r]:s.NEAREST_MIPMAP_LINEAR,[Yt]:s.LINEAR,[za]:s.LINEAR_MIPMAP_NEAREST,[Gn]:s.LINEAR_MIPMAP_LINEAR},He={[ff]:s.NEVER,[wu]:s.ALWAYS,[pf]:s.LESS,[Su]:s.LEQUAL,[mf]:s.EQUAL,[bu]:s.GEQUAL,[gf]:s.GREATER,[xf]:s.NOTEQUAL};function nt(A,M){if(M.type===kn&&e.has("OES_texture_float_linear")===!1&&(M.magFilter===Yt||M.magFilter===za||M.magFilter===_r||M.magFilter===Gn||M.minFilter===Yt||M.minFilter===za||M.minFilter===_r||M.minFilter===Gn)&&Ve("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),s.texParameteri(A,s.TEXTURE_WRAP_S,Fe[M.wrapS]),s.texParameteri(A,s.TEXTURE_WRAP_T,Fe[M.wrapT]),(A===s.TEXTURE_3D||A===s.TEXTURE_2D_ARRAY)&&s.texParameteri(A,s.TEXTURE_WRAP_R,Fe[M.wrapR]),s.texParameteri(A,s.TEXTURE_MAG_FILTER,Pt[M.magFilter]),s.texParameteri(A,s.TEXTURE_MIN_FILTER,Pt[M.minFilter]),M.compareFunction&&(s.texParameteri(A,s.TEXTURE_COMPARE_MODE,s.COMPARE_REF_TO_TEXTURE),s.texParameteri(A,s.TEXTURE_COMPARE_FUNC,He[M.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(M.magFilter===Qt||M.minFilter!==_r&&M.minFilter!==Gn||M.type===kn&&e.has("OES_texture_float_linear")===!1)return;if(M.anisotropy>1||n.get(M).__currentAnisotropy){const O=e.get("EXT_texture_filter_anisotropic");s.texParameterf(A,O.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(M.anisotropy,i.getMaxAnisotropy())),n.get(M).__currentAnisotropy=M.anisotropy}}}function rt(A,M){let O=!1;A.__webglInit===void 0&&(A.__webglInit=!0,M.addEventListener("dispose",I),D(M));const se=M.source;let Q=u.get(se);Q===void 0&&(Q={},u.set(se,Q));const ce=$(M);if(ce!==A.__cacheKey){Q[ce]===void 0&&(Q[ce]={texture:s.createTexture(),usedTimes:0},a.memory.textures++,O=!0),Q[ce].usedTimes++;const ge=Q[A.__cacheKey];ge!==void 0&&(Q[A.__cacheKey].usedTimes--,ge.usedTimes===0&&G(M)),A.__cacheKey=ce,A.__webglTexture=Q[ce].texture}return O}function ee(A,M,O){return Math.floor(Math.floor(A/O)/M)}function ue(A,M,O,se){const ce=A.updateRanges;if(ce.length===0)t.texSubImage2D(s.TEXTURE_2D,0,0,0,M.width,M.height,O,se,M.data);else{ce.sort((P,J)=>P.start-J.start);let ge=0;for(let P=1;P<ce.length;P++){const J=ce[ge],Y=ce[P],fe=J.start+J.count,ae=ee(Y.start,M.width,4),he=ee(J.start,M.width,4);Y.start<=fe+1&&ae===he&&ee(Y.start+Y.count-1,M.width,4)===ae?J.count=Math.max(J.count,Y.start+Y.count-J.start):(++ge,ce[ge]=Y)}ce.length=ge+1;const Z=t.getParameter(s.UNPACK_ROW_LENGTH),K=t.getParameter(s.UNPACK_SKIP_PIXELS),de=t.getParameter(s.UNPACK_SKIP_ROWS);t.pixelStorei(s.UNPACK_ROW_LENGTH,M.width);for(let P=0,J=ce.length;P<J;P++){const Y=ce[P],fe=Math.floor(Y.start/4),ae=Math.ceil(Y.count/4),he=fe%M.width,Ne=Math.floor(fe/M.width),et=ae,re=1;t.pixelStorei(s.UNPACK_SKIP_PIXELS,he),t.pixelStorei(s.UNPACK_SKIP_ROWS,Ne),t.texSubImage2D(s.TEXTURE_2D,0,he,Ne,et,re,O,se,M.data)}A.clearUpdateRanges(),t.pixelStorei(s.UNPACK_ROW_LENGTH,Z),t.pixelStorei(s.UNPACK_SKIP_PIXELS,K),t.pixelStorei(s.UNPACK_SKIP_ROWS,de)}}function le(A,M,O){let se=s.TEXTURE_2D;(M.isDataArrayTexture||M.isCompressedArrayTexture)&&(se=s.TEXTURE_2D_ARRAY),M.isData3DTexture&&(se=s.TEXTURE_3D);const Q=rt(A,M),ce=M.source;t.bindTexture(se,A.__webglTexture,s.TEXTURE0+O);const ge=n.get(ce);if(ce.version!==ge.__version||Q===!0){if(t.activeTexture(s.TEXTURE0+O),(typeof ImageBitmap<"u"&&M.image instanceof ImageBitmap)===!1){const re=ht.getPrimaries(ht.workingColorSpace),ke=M.colorSpace===vi?null:ht.getPrimaries(M.colorSpace),je=M.colorSpace===vi||re===ke?s.NONE:s.BROWSER_DEFAULT_WEBGL;t.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,M.flipY),t.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,M.premultiplyAlpha),t.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,je)}t.pixelStorei(s.UNPACK_ALIGNMENT,M.unpackAlignment);let K=_(M.image,!1,i.maxTextureSize);K=Oe(M,K);const de=r.convert(M.format,M.colorSpace),P=r.convert(M.type);let J=T(M.internalFormat,de,P,M.normalized,M.colorSpace,M.isVideoTexture);nt(se,M);let Y;const fe=M.mipmaps,ae=M.isVideoTexture!==!0,he=ge.__version===void 0||Q===!0,Ne=ce.dataReady,et=b(M,K);if(M.isDepthTexture)J=x(M.format===_i,M.type),he&&(ae?t.texStorage2D(s.TEXTURE_2D,1,J,K.width,K.height):t.texImage2D(s.TEXTURE_2D,0,J,K.width,K.height,0,de,P,null));else if(M.isDataTexture)if(fe.length>0){ae&&he&&t.texStorage2D(s.TEXTURE_2D,et,J,fe[0].width,fe[0].height);for(let re=0,ke=fe.length;re<ke;re++)Y=fe[re],ae?Ne&&t.texSubImage2D(s.TEXTURE_2D,re,0,0,Y.width,Y.height,de,P,Y.data):t.texImage2D(s.TEXTURE_2D,re,J,Y.width,Y.height,0,de,P,Y.data);M.generateMipmaps=!1}else ae?(he&&t.texStorage2D(s.TEXTURE_2D,et,J,K.width,K.height),Ne&&ue(M,K,de,P)):t.texImage2D(s.TEXTURE_2D,0,J,K.width,K.height,0,de,P,K.data);else if(M.isCompressedTexture)if(M.isCompressedArrayTexture){ae&&he&&t.texStorage3D(s.TEXTURE_2D_ARRAY,et,J,fe[0].width,fe[0].height,K.depth);for(let re=0,ke=fe.length;re<ke;re++)if(Y=fe[re],M.format!==Vn)if(de!==null)if(ae){if(Ne)if(M.layerUpdates.size>0){const je=Mh(Y.width,Y.height,M.format,M.type);for(const be of M.layerUpdates){const St=Y.data.subarray(be*je/Y.data.BYTES_PER_ELEMENT,(be+1)*je/Y.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(s.TEXTURE_2D_ARRAY,re,0,0,be,Y.width,Y.height,1,de,St)}}else t.compressedTexSubImage3D(s.TEXTURE_2D_ARRAY,re,0,0,0,Y.width,Y.height,K.depth,de,Y.data)}else t.compressedTexImage3D(s.TEXTURE_2D_ARRAY,re,J,Y.width,Y.height,K.depth,0,Y.data,0,0);else Ve("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else ae?Ne&&t.texSubImage3D(s.TEXTURE_2D_ARRAY,re,0,0,0,Y.width,Y.height,K.depth,de,P,Y.data):t.texImage3D(s.TEXTURE_2D_ARRAY,re,J,Y.width,Y.height,K.depth,0,de,P,Y.data);M.layerUpdates.size>0&&M.clearLayerUpdates()}else{ae&&he&&t.texStorage2D(s.TEXTURE_2D,et,J,fe[0].width,fe[0].height);for(let re=0,ke=fe.length;re<ke;re++)Y=fe[re],M.format!==Vn?de!==null?ae?Ne&&t.compressedTexSubImage2D(s.TEXTURE_2D,re,0,0,Y.width,Y.height,de,Y.data):t.compressedTexImage2D(s.TEXTURE_2D,re,J,Y.width,Y.height,0,Y.data):Ve("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):ae?Ne&&t.texSubImage2D(s.TEXTURE_2D,re,0,0,Y.width,Y.height,de,P,Y.data):t.texImage2D(s.TEXTURE_2D,re,J,Y.width,Y.height,0,de,P,Y.data)}else if(M.isDataArrayTexture)if(ae){if(he&&t.texStorage3D(s.TEXTURE_2D_ARRAY,et,J,K.width,K.height,K.depth),Ne)if(M.layerUpdates.size>0){const re=Mh(K.width,K.height,M.format,M.type);for(const ke of M.layerUpdates){const je=K.data.subarray(ke*re/K.data.BYTES_PER_ELEMENT,(ke+1)*re/K.data.BYTES_PER_ELEMENT);t.texSubImage3D(s.TEXTURE_2D_ARRAY,0,0,0,ke,K.width,K.height,1,de,P,je)}M.clearLayerUpdates()}else t.texSubImage3D(s.TEXTURE_2D_ARRAY,0,0,0,0,K.width,K.height,K.depth,de,P,K.data)}else t.texImage3D(s.TEXTURE_2D_ARRAY,0,J,K.width,K.height,K.depth,0,de,P,K.data);else if(M.isData3DTexture)ae?(he&&t.texStorage3D(s.TEXTURE_3D,et,J,K.width,K.height,K.depth),Ne&&t.texSubImage3D(s.TEXTURE_3D,0,0,0,0,K.width,K.height,K.depth,de,P,K.data)):t.texImage3D(s.TEXTURE_3D,0,J,K.width,K.height,K.depth,0,de,P,K.data);else if(M.isFramebufferTexture){if(he)if(ae)t.texStorage2D(s.TEXTURE_2D,et,J,K.width,K.height);else{let re=K.width,ke=K.height;for(let je=0;je<et;je++)t.texImage2D(s.TEXTURE_2D,je,J,re,ke,0,de,P,null),re>>=1,ke>>=1}}else if(M.isHTMLTexture){if("texElementImage2D"in s){const re=s.canvas;if(re.hasAttribute("layoutsubtree")||re.setAttribute("layoutsubtree","true"),K.parentNode!==re){re.appendChild(K),d.add(M),re.onpaint=ke=>{const je=ke.changedElements;for(const be of d)je.includes(be.image)&&(be.needsUpdate=!0)},re.requestPaint();return}if(s.texElementImage2D.length===3)s.texElementImage2D(s.TEXTURE_2D,s.RGBA8,K);else{const je=s.RGBA,be=s.RGBA,St=s.UNSIGNED_BYTE;s.texElementImage2D(s.TEXTURE_2D,0,je,be,St,K)}s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MIN_FILTER,s.LINEAR),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_S,s.CLAMP_TO_EDGE),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_T,s.CLAMP_TO_EDGE)}}else if(fe.length>0){if(ae&&he){const re=We(fe[0]);t.texStorage2D(s.TEXTURE_2D,et,J,re.width,re.height)}for(let re=0,ke=fe.length;re<ke;re++)Y=fe[re],ae?Ne&&t.texSubImage2D(s.TEXTURE_2D,re,0,0,de,P,Y):t.texImage2D(s.TEXTURE_2D,re,J,de,P,Y);M.generateMipmaps=!1}else if(ae){if(he){const re=We(K);t.texStorage2D(s.TEXTURE_2D,et,J,re.width,re.height)}Ne&&t.texSubImage2D(s.TEXTURE_2D,0,0,0,de,P,K)}else t.texImage2D(s.TEXTURE_2D,0,J,de,P,K);w(M)&&M.mipmapsAutoUpdate===!0&&y(se),ge.__version=ce.version,M.onUpdate&&M.onUpdate(M)}A.__version=M.version}function Te(A,M,O){if(M.image.length!==6)return;const se=rt(A,M),Q=M.source;t.bindTexture(s.TEXTURE_CUBE_MAP,A.__webglTexture,s.TEXTURE0+O);const ce=n.get(Q);if(Q.version!==ce.__version||se===!0){t.activeTexture(s.TEXTURE0+O);const ge=ht.getPrimaries(ht.workingColorSpace),Z=M.colorSpace===vi?null:ht.getPrimaries(M.colorSpace),K=M.colorSpace===vi||ge===Z?s.NONE:s.BROWSER_DEFAULT_WEBGL;t.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,M.flipY),t.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,M.premultiplyAlpha),t.pixelStorei(s.UNPACK_ALIGNMENT,M.unpackAlignment),t.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,K);const de=M.isCompressedTexture||M.image[0].isCompressedTexture,P=M.image[0]&&M.image[0].isDataTexture,J=[];for(let be=0;be<6;be++)!de&&!P?J[be]=_(M.image[be],!0,i.maxCubemapSize):J[be]=P?M.image[be].image:M.image[be],J[be]=Oe(M,J[be]);const Y=J[0],fe=r.convert(M.format,M.colorSpace),ae=r.convert(M.type);let he=T(M.internalFormat,fe,ae,M.normalized,M.colorSpace);const Ne=M.isVideoTexture!==!0,et=ce.__version===void 0||se===!0,re=Q.dataReady;let ke=b(M,Y);nt(s.TEXTURE_CUBE_MAP,M);let je;if(M.isDepthTexture){if(he=x(M.format===_i,M.type),et)if(Ne)t.texStorage2D(s.TEXTURE_CUBE_MAP,1,he,Y.width,Y.height);else for(let be=0;be<6;be++)t.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+be,0,he,Y.width,Y.height,0,fe,ae,null)}else if(de){Ne&&et&&t.texStorage2D(s.TEXTURE_CUBE_MAP,ke,he,Y.width,Y.height);for(let be=0;be<6;be++){je=J[be].mipmaps;for(let St=0;St<je.length;St++){const Wt=je[St];M.format!==Vn?fe!==null?Ne?re&&t.compressedTexSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+be,St,0,0,Wt.width,Wt.height,fe,Wt.data):t.compressedTexImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+be,St,he,Wt.width,Wt.height,0,Wt.data):Ve("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Ne?re&&t.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+be,St,0,0,Wt.width,Wt.height,fe,ae,Wt.data):t.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+be,St,he,Wt.width,Wt.height,0,fe,ae,Wt.data)}}}else{if(je=M.mipmaps,Ne&&et){je.length>0&&ke++;const be=We(J[0]);t.texStorage2D(s.TEXTURE_CUBE_MAP,ke,he,be.width,be.height)}for(let be=0;be<6;be++)if(P){Ne?re&&t.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+be,0,0,0,J[be].width,J[be].height,fe,ae,J[be].data):t.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+be,0,he,J[be].width,J[be].height,0,fe,ae,J[be].data);for(let St=0;St<je.length;St++){const hi=je[St].image[be].image;Ne?re&&t.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+be,St+1,0,0,hi.width,hi.height,fe,ae,hi.data):t.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+be,St+1,he,hi.width,hi.height,0,fe,ae,hi.data)}}else{Ne?re&&t.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+be,0,0,0,fe,ae,J[be]):t.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+be,0,he,fe,ae,J[be]);for(let St=0;St<je.length;St++){const Wt=je[St];Ne?re&&t.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+be,St+1,0,0,fe,ae,Wt.image[be]):t.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+be,St+1,he,fe,ae,Wt.image[be])}}}w(M)&&M.mipmapsAutoUpdate===!0&&y(s.TEXTURE_CUBE_MAP),ce.__version=Q.version,M.onUpdate&&M.onUpdate(M)}A.__version=M.version}function ve(A,M,O,se,Q,ce){const ge=r.convert(O.format,O.colorSpace),Z=r.convert(O.type),K=T(O.internalFormat,ge,Z,O.normalized,O.colorSpace),de=n.get(M),P=n.get(O);if(P.__renderTarget=M,!de.__hasExternalTextures){const J=Math.max(1,M.width>>ce),Y=Math.max(1,M.height>>ce);Q===s.TEXTURE_3D||Q===s.TEXTURE_2D_ARRAY?t.texImage3D(Q,ce,K,J,Y,M.depth,0,ge,Z,null):t.texImage2D(Q,ce,K,J,Y,0,ge,Z,null)}t.bindFramebuffer(s.FRAMEBUFFER,A),me(M)?o.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,se,Q,P.__webglTexture,0,Et(M)):(Q===s.TEXTURE_2D||Q>=s.TEXTURE_CUBE_MAP_POSITIVE_X&&Q<=s.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&s.framebufferTexture2D(s.FRAMEBUFFER,se,Q,P.__webglTexture,ce),t.bindFramebuffer(s.FRAMEBUFFER,null)}function Je(A,M,O){if(s.bindRenderbuffer(s.RENDERBUFFER,A),M.depthBuffer){const se=M.depthTexture,Q=se&&se.isDepthTexture?se.type:null,ce=x(M.stencilBuffer,Q),ge=M.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT;me(M)?o.renderbufferStorageMultisampleEXT(s.RENDERBUFFER,Et(M),ce,M.width,M.height):O?s.renderbufferStorageMultisample(s.RENDERBUFFER,Et(M),ce,M.width,M.height):s.renderbufferStorage(s.RENDERBUFFER,ce,M.width,M.height),s.framebufferRenderbuffer(s.FRAMEBUFFER,ge,s.RENDERBUFFER,A)}else{const se=M.textures;for(let Q=0;Q<se.length;Q++){const ce=se[Q],ge=r.convert(ce.format,ce.colorSpace),Z=r.convert(ce.type),K=T(ce.internalFormat,ge,Z,ce.normalized,ce.colorSpace);me(M)?o.renderbufferStorageMultisampleEXT(s.RENDERBUFFER,Et(M),K,M.width,M.height):O?s.renderbufferStorageMultisample(s.RENDERBUFFER,Et(M),K,M.width,M.height):s.renderbufferStorage(s.RENDERBUFFER,K,M.width,M.height)}}s.bindRenderbuffer(s.RENDERBUFFER,null)}function Ie(A,M,O){const se=M.isWebGLCubeRenderTarget===!0;if(t.bindFramebuffer(s.FRAMEBUFFER,A),!(M.depthTexture&&M.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");const Q=n.get(M.depthTexture);Q.__renderTarget=M;const ce=se?M.depthTexture.image[0]:M.depthTexture.image;(!Q.__webglTexture||ce.width!==M.width||ce.height!==M.height)&&(ce.width=M.width,ce.height=M.height,M.depthTexture.needsUpdate=!0),se?Se(M.depthTexture,0):_e(M.depthTexture,0);const ge=Q.__webglTexture,Z=Et(M),K=se?s.TEXTURE_CUBE_MAP_POSITIVE_X+O:s.TEXTURE_2D,de=M.depthTexture.format===_i?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT;if(M.depthTexture.format===Si)me(M)?o.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,de,K,ge,0,Z):s.framebufferTexture2D(s.FRAMEBUFFER,de,K,ge,0);else if(M.depthTexture.format===_i)me(M)?o.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,de,K,ge,0,Z):s.framebufferTexture2D(s.FRAMEBUFFER,de,K,ge,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function at(A){const M=n.get(A),O=A.isWebGLCubeRenderTarget===!0;if(M.__boundDepthTexture!==A.depthTexture){const se=A.depthTexture;if(M.__depthDisposeCallback&&M.__depthDisposeCallback(),se){const Q=()=>{delete M.__boundDepthTexture,delete M.__depthDisposeCallback,se.removeEventListener("dispose",Q)};se.addEventListener("dispose",Q),M.__depthDisposeCallback=Q}M.__boundDepthTexture=se}if(A.depthTexture&&!M.__autoAllocateDepthBuffer)if(O)for(let se=0;se<6;se++)Ie(M.__webglFramebuffer[se],A,se);else A.texture.mipmaps.length>0?Ie(M.__webglFramebuffer[0],A,0):Ie(M.__webglFramebuffer,A,0);else if(O){M.__webglDepthbuffer=[];for(let se=0;se<6;se++)if(t.bindFramebuffer(s.FRAMEBUFFER,M.__webglFramebuffer[se]),M.__webglDepthbuffer[se]===void 0)M.__webglDepthbuffer[se]=s.createRenderbuffer(),Je(M.__webglDepthbuffer[se],A,!1);else{const Q=A.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,ce=M.__webglDepthbuffer[se];s.bindRenderbuffer(s.RENDERBUFFER,ce),s.framebufferRenderbuffer(s.FRAMEBUFFER,Q,s.RENDERBUFFER,ce)}}else if(A.texture.mipmaps.length>0?t.bindFramebuffer(s.FRAMEBUFFER,M.__webglFramebuffer[0]):t.bindFramebuffer(s.FRAMEBUFFER,M.__webglFramebuffer),M.__webglDepthbuffer===void 0)M.__webglDepthbuffer=s.createRenderbuffer(),Je(M.__webglDepthbuffer,A,!1);else{const Q=A.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,ce=M.__webglDepthbuffer;s.bindRenderbuffer(s.RENDERBUFFER,ce),s.framebufferRenderbuffer(s.FRAMEBUFFER,Q,s.RENDERBUFFER,ce)}t.bindFramebuffer(s.FRAMEBUFFER,null)}function ot(A,M,O){const se=n.get(A);M!==void 0&&ve(se.__webglFramebuffer,A,A.texture,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,0),O!==void 0&&at(A)}function _t(A){const M=A.texture,O=n.get(A),se=n.get(M);A.addEventListener("dispose",U),D(A);const Q=A.textures,ce=A.isWebGLCubeRenderTarget===!0,ge=Q.length>1;if(ge||(se.__webglTexture===void 0&&(se.__webglTexture=s.createTexture()),se.__version=M.version,a.memory.textures++),ce){O.__webglFramebuffer=[];for(let Z=0;Z<6;Z++)if(M.mipmaps.length>0){O.__webglFramebuffer[Z]=[];for(let K=0;K<M.mipmaps.length;K++)O.__webglFramebuffer[Z][K]=s.createFramebuffer()}else O.__webglFramebuffer[Z]=s.createFramebuffer()}else{if(M.mipmaps.length>0){O.__webglFramebuffer=[];for(let Z=0;Z<M.mipmaps.length;Z++)O.__webglFramebuffer[Z]=s.createFramebuffer()}else O.__webglFramebuffer=s.createFramebuffer();if(ge)for(let Z=0,K=Q.length;Z<K;Z++){const de=n.get(Q[Z]);de.__webglTexture===void 0&&(de.__webglTexture=s.createTexture(),a.memory.textures++)}if(A.samples>0&&me(A)===!1){O.__webglMultisampledFramebuffer=s.createFramebuffer(),O.__webglColorRenderbuffer=[],t.bindFramebuffer(s.FRAMEBUFFER,O.__webglMultisampledFramebuffer);for(let Z=0;Z<Q.length;Z++){const K=Q[Z];O.__webglColorRenderbuffer[Z]=s.createRenderbuffer(),s.bindRenderbuffer(s.RENDERBUFFER,O.__webglColorRenderbuffer[Z]);const de=r.convert(K.format,K.colorSpace),P=r.convert(K.type),J=T(K.internalFormat,de,P,K.normalized,K.colorSpace,A.isXRRenderTarget===!0),Y=Et(A);s.renderbufferStorageMultisample(s.RENDERBUFFER,Y,J,A.width,A.height),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+Z,s.RENDERBUFFER,O.__webglColorRenderbuffer[Z])}s.bindRenderbuffer(s.RENDERBUFFER,null),A.depthBuffer&&(O.__webglDepthRenderbuffer=s.createRenderbuffer(),Je(O.__webglDepthRenderbuffer,A,!0)),t.bindFramebuffer(s.FRAMEBUFFER,null)}}if(ce){t.bindTexture(s.TEXTURE_CUBE_MAP,se.__webglTexture),nt(s.TEXTURE_CUBE_MAP,M);for(let Z=0;Z<6;Z++)if(M.mipmaps.length>0)for(let K=0;K<M.mipmaps.length;K++)ve(O.__webglFramebuffer[Z][K],A,M,s.COLOR_ATTACHMENT0,s.TEXTURE_CUBE_MAP_POSITIVE_X+Z,K);else ve(O.__webglFramebuffer[Z],A,M,s.COLOR_ATTACHMENT0,s.TEXTURE_CUBE_MAP_POSITIVE_X+Z,0);w(M)?y(s.TEXTURE_CUBE_MAP):M.mipmaps.length>0&&s.texParameteri(s.TEXTURE_CUBE_MAP,s.TEXTURE_MAX_LEVEL,M.mipmaps.length-1),t.unbindTexture()}else if(ge){for(let Z=0,K=Q.length;Z<K;Z++){const de=Q[Z],P=n.get(de);let J=s.TEXTURE_2D;(A.isWebGL3DRenderTarget||A.isWebGLArrayRenderTarget)&&(J=A.isWebGL3DRenderTarget?s.TEXTURE_3D:s.TEXTURE_2D_ARRAY),t.bindTexture(J,P.__webglTexture),nt(J,de),ve(O.__webglFramebuffer,A,de,s.COLOR_ATTACHMENT0+Z,J,0),w(de)&&y(J)}t.unbindTexture()}else{let Z=s.TEXTURE_2D;if((A.isWebGL3DRenderTarget||A.isWebGLArrayRenderTarget)&&(Z=A.isWebGL3DRenderTarget?s.TEXTURE_3D:s.TEXTURE_2D_ARRAY),t.bindTexture(Z,se.__webglTexture),nt(Z,M),M.mipmaps.length>0)for(let K=0;K<M.mipmaps.length;K++)ve(O.__webglFramebuffer[K],A,M,s.COLOR_ATTACHMENT0,Z,K);else ve(O.__webglFramebuffer,A,M,s.COLOR_ATTACHMENT0,Z,0);w(M)?y(Z):M.mipmaps.length>0&&s.texParameteri(Z,s.TEXTURE_MAX_LEVEL,M.mipmaps.length-1),t.unbindTexture()}A.depthBuffer&&at(A)}function k(A){const M=A.textures;for(let O=0,se=M.length;O<se;O++){const Q=M[O];if(w(Q)&&Q.mipmapsAutoUpdate===!0){const ce=E(A),ge=n.get(Q).__webglTexture;t.bindTexture(ce,ge),y(ce),t.unbindTexture()}}}const kt=[];function it(A){if(A.samples>0){if(me(A)===!1){const M=A.textures,O=A.width,se=A.height;let Q=s.COLOR_BUFFER_BIT;const ce=A.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,ge=n.get(A),Z=M.length>1;if(Z)for(let de=0;de<M.length;de++)t.bindFramebuffer(s.FRAMEBUFFER,ge.__webglMultisampledFramebuffer),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+de,s.RENDERBUFFER,null),t.bindFramebuffer(s.FRAMEBUFFER,ge.__webglFramebuffer),s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0+de,s.TEXTURE_2D,null,0);t.bindFramebuffer(s.READ_FRAMEBUFFER,ge.__webglMultisampledFramebuffer),A.texture.mipmaps.length>0?t.bindFramebuffer(s.DRAW_FRAMEBUFFER,ge.__webglFramebuffer[0]):t.bindFramebuffer(s.DRAW_FRAMEBUFFER,ge.__webglFramebuffer);for(let de=0;de<M.length;de++){if(A.resolveDepthBuffer&&(A.depthBuffer&&(Q|=s.DEPTH_BUFFER_BIT),A.stencilBuffer&&A.resolveStencilBuffer&&(Q|=s.STENCIL_BUFFER_BIT)),Z){s.framebufferRenderbuffer(s.READ_FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.RENDERBUFFER,ge.__webglColorRenderbuffer[de]);const P=n.get(M[de]).__webglTexture;s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,P,0)}s.blitFramebuffer(0,0,O,se,0,0,O,se,Q,s.NEAREST),l===!0&&(kt.length=0,kt.push(s.COLOR_ATTACHMENT0+de),A.depthBuffer&&A.storeMultisampledDepthBuffer===!1&&kt.push(ce),s.invalidateFramebuffer(s.READ_FRAMEBUFFER,kt))}if(t.bindFramebuffer(s.READ_FRAMEBUFFER,null),t.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),Z)for(let de=0;de<M.length;de++){t.bindFramebuffer(s.FRAMEBUFFER,ge.__webglMultisampledFramebuffer),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+de,s.RENDERBUFFER,ge.__webglColorRenderbuffer[de]);const P=n.get(M[de]).__webglTexture;t.bindFramebuffer(s.FRAMEBUFFER,ge.__webglFramebuffer),s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0+de,s.TEXTURE_2D,P,0)}t.bindFramebuffer(s.DRAW_FRAMEBUFFER,ge.__webglMultisampledFramebuffer)}else if(A.depthBuffer&&A.storeMultisampledDepthBuffer===!1&&l){const M=A.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT;s.invalidateFramebuffer(s.DRAW_FRAMEBUFFER,[M])}}}function Et(A){return Math.min(i.maxSamples,A.samples)}function me(A){const M=n.get(A);return A.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&M.__useRenderToTexture!==!1}function Nt(A){const M=a.render.frame;h.get(A)!==M&&(h.set(A,M),A.update())}function Oe(A,M){const O=A.colorSpace,se=A.format,Q=A.type;return A.isCompressedTexture===!0||A.isVideoTexture===!0||O!==ua&&O!==vi&&(ht.getTransfer(O)===yt?(se!==Vn||Q!==bn)&&Ve("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):ft("WebGLTextures: Unsupported texture color space:",O)),M}function We(A){return typeof HTMLImageElement<"u"&&A instanceof HTMLImageElement?(c.width=A.naturalWidth||A.width,c.height=A.naturalHeight||A.height):typeof VideoFrame<"u"&&A instanceof VideoFrame?(c.width=A.displayWidth,c.height=A.displayHeight):(c.width=A.width,c.height=A.height),c}this.allocateTextureUnit=Be,this.resetTextureUnits=j,this.getTextureUnits=te,this.setTextureUnits=Ee,this.setTexture2D=_e,this.setTexture2DArray=Ae,this.setTexture3D=Ue,this.setTextureCube=Se,this.rebindTextures=ot,this.setupRenderTarget=_t,this.updateRenderTargetMipmap=k,this.updateMultisampleRenderTarget=it,this.setupDepthRenderbuffer=at,this.setupFrameBufferTexture=ve,this.useMultisampledRTT=me,this.dispose=B}function Uv(s,e){function t(n,i=vi){let r;const a=ht.getTransfer(i);if(n===bn)return s.UNSIGNED_BYTE;if(n===Bl)return s.UNSIGNED_SHORT_4_4_4_4;if(n===Hl)return s.UNSIGNED_SHORT_5_5_5_1;if(n===vu)return s.UNSIGNED_INT_5_9_9_9_REV;if(n===_u)return s.UNSIGNED_INT_10F_11F_11F_REV;if(n===gu)return s.BYTE;if(n===xu)return s.SHORT;if(n===tr)return s.UNSIGNED_SHORT;if(n===zl)return s.INT;if(n===Yn)return s.UNSIGNED_INT;if(n===kn)return s.FLOAT;if(n===on)return s.HALF_FLOAT;if(n===Mu)return s.ALPHA;if(n===yu)return s.RGB;if(n===Vn)return s.RGBA;if(n===Si)return s.DEPTH_COMPONENT;if(n===_i)return s.DEPTH_STENCIL;if(n===Gl)return s.RED;if(n===Vl)return s.RED_INTEGER;if(n===Fi)return s.RG;if(n===Wl)return s.RG_INTEGER;if(n===Xl)return s.RGBA_INTEGER;if(n===ea||n===ta||n===na||n===ia)if(a===yt)if(r=e.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===ea)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===ta)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===na)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===ia)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=e.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===ea)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===ta)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===na)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===ia)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===Uo||n===Fo||n===Oo||n===zo)if(r=e.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===Uo)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===Fo)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Oo)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===zo)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===Bo||n===Ho||n===Go||n===Vo||n===Wo||n===ca||n===Xo)if(r=e.get("WEBGL_compressed_texture_etc"),r!==null){if(n===Bo||n===Ho)return a===yt?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===Go)return a===yt?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC;if(n===Vo)return r.COMPRESSED_R11_EAC;if(n===Wo)return r.COMPRESSED_SIGNED_R11_EAC;if(n===ca)return r.COMPRESSED_RG11_EAC;if(n===Xo)return r.COMPRESSED_SIGNED_RG11_EAC}else return null;if(n===qo||n===Yo||n===$o||n===Zo||n===Ko||n===Jo||n===Qo||n===jo||n===el||n===tl||n===nl||n===il||n===sl||n===rl)if(r=e.get("WEBGL_compressed_texture_astc"),r!==null){if(n===qo)return a===yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===Yo)return a===yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===$o)return a===yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===Zo)return a===yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===Ko)return a===yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===Jo)return a===yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===Qo)return a===yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===jo)return a===yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===el)return a===yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===tl)return a===yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===nl)return a===yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===il)return a===yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===sl)return a===yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===rl)return a===yt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===al||n===ol||n===ll)if(r=e.get("EXT_texture_compression_bptc"),r!==null){if(n===al)return a===yt?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===ol)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===ll)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===cl||n===hl||n===ha||n===ul)if(r=e.get("EXT_texture_compression_rgtc"),r!==null){if(n===cl)return r.COMPRESSED_RED_RGTC1_EXT;if(n===hl)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===ha)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===ul)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===ps?s.UNSIGNED_INT_24_8:s[n]!==void 0?s[n]:null}return{convert:t}}const Fv=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,Ov=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`;class zv{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){const n=new Fu(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){const t=e.cameras[0].viewport,n=new an({vertexShader:Fv,fragmentShader:Ov,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new ut(new Hi(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class Bv extends zi{constructor(e,t){super();const n=this;let i=null,r=1,a=null,o="local-floor",l=1,c=null,h=null,d=null,f=null,u=null,p=null;const v=typeof XRWebGLBinding<"u",m=new zv,g={},_=t.getContextAttributes();let w=null,y=null;const E=[],T=[],x=new ne;let b=null,D=null;const R=new pn;R.viewport=new Lt;const I=new pn;I.viewport=new Lt;const U=[R,I],H=new Zp;let L=null,B=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function($){let _e=E[$];return _e===void 0&&(_e=new qa,E[$]=_e),_e.getTargetRaySpace()},this.getControllerGrip=function($){let _e=E[$];return _e===void 0&&(_e=new qa,E[$]=_e),_e.getGripSpace()},this.getHand=function($){let _e=E[$];return _e===void 0&&(_e=new qa,E[$]=_e),_e.getHandSpace()};function q($){const _e=T.indexOf($.inputSource);if(_e===-1)return;const Ae=E[_e];Ae!==void 0&&(Ae.update($.inputSource,$.frame,c||a),Ae.dispatchEvent({type:$.type,data:$.inputSource}))}function G(){i.removeEventListener("select",q),i.removeEventListener("selectstart",q),i.removeEventListener("selectend",q),i.removeEventListener("squeeze",q),i.removeEventListener("squeezestart",q),i.removeEventListener("squeezeend",q),i.removeEventListener("end",G),i.removeEventListener("inputsourceschange",ie);for(let $=0;$<E.length;$++){const _e=T[$];_e!==null&&(T[$]=null,E[$].disconnect(_e))}L=null,B=null,m.reset();for(const $ in g)delete g[$];if(e.setRenderTarget(w),u=null,f=null,d=null,i=null,y=null,Be.stop(),n.isPresenting=!1,e.setPixelRatio(b),e.setSize(x.width,x.height,!1),D!==null){const $=D.camera;$.fov=D.fov,$.zoom=D.zoom,$.updateProjectionMatrix(),D=null}n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function($){r=$,n.isPresenting===!0&&Ve("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function($){o=$,n.isPresenting===!0&&Ve("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function($){c=$},this.getBaseLayer=function(){return f!==null?f:u},this.getBinding=function(){return d===null&&v&&(d=new XRWebGLBinding(i,t)),d},this.getFrame=function(){return p},this.getSession=function(){return i},this.setSession=async function($){if(i=$,i!==null){if(w=e.getRenderTarget(),i.addEventListener("select",q),i.addEventListener("selectstart",q),i.addEventListener("selectend",q),i.addEventListener("squeeze",q),i.addEventListener("squeezestart",q),i.addEventListener("squeezeend",q),i.addEventListener("end",G),i.addEventListener("inputsourceschange",ie),_.xrCompatible!==!0&&await t.makeXRCompatible(),b=e.getPixelRatio(),e.getSize(x),v&&"createProjectionLayer"in XRWebGLBinding.prototype){let Ae=null,Ue=null,Se=null;_.depth&&(Se=_.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,Ae=_.stencil?_i:Si,Ue=_.stencil?ps:Yn);const Fe={colorFormat:t.RGBA8,depthFormat:Se,scaleFactor:r};d=this.getBinding(),f=d.createProjectionLayer(Fe),i.updateRenderState({layers:[f]}),e.setPixelRatio(1),e.setSize(f.textureWidth,f.textureHeight,!1),y=new $t(f.textureWidth,f.textureHeight,{format:Vn,type:bn,depthTexture:new ms(f.textureWidth,f.textureHeight,Ue,void 0,void 0,void 0,void 0,void 0,void 0,Ae),stencilBuffer:_.stencil,colorSpace:e.outputColorSpace,samples:_.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}else{const Ae={antialias:_.antialias,alpha:!0,depth:_.depth,stencil:_.stencil,framebufferScaleFactor:r};u=new XRWebGLLayer(i,t,Ae),i.updateRenderState({baseLayer:u}),e.setPixelRatio(1),e.setSize(u.framebufferWidth,u.framebufferHeight,!1),y=new $t(u.framebufferWidth,u.framebufferHeight,{format:Vn,type:bn,colorSpace:e.outputColorSpace,stencilBuffer:_.stencil,resolveDepthBuffer:u.ignoreDepthValues===!1,resolveStencilBuffer:u.ignoreDepthValues===!1,storeMultisampledDepthBuffer:u.ignoreDepthValues===!1,storeMultisampledStencilBuffer:u.ignoreDepthValues===!1})}y.isXRRenderTarget=!0,this.setFoveation(l),c=null,a=await i.requestReferenceSpace(o),Be.setContext(i),Be.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(i!==null)return i.environmentBlendMode},this.getDepthTexture=function(){return m.getDepthTexture()};function ie($){for(let _e=0;_e<$.removed.length;_e++){const Ae=$.removed[_e],Ue=T.indexOf(Ae);Ue>=0&&(T[Ue]=null,E[Ue].disconnect(Ae))}for(let _e=0;_e<$.added.length;_e++){const Ae=$.added[_e];let Ue=T.indexOf(Ae);if(Ue===-1){for(let Fe=0;Fe<E.length;Fe++)if(Fe>=T.length){T.push(Ae),Ue=Fe;break}else if(T[Fe]===null){T[Fe]=Ae,Ue=Fe;break}if(Ue===-1)break}const Se=E[Ue];Se&&Se.connect(Ae)}}function X($,_e){_e===null?$.matrixWorld.copy($.matrix):$.matrixWorld.multiplyMatrices(_e.matrixWorld,$.matrix),$.matrixWorldInverse.copy($.matrixWorld).invert()}this.updateCamera=function($){if(i===null)return;let _e=$.near,Ae=$.far;m.texture!==null&&(m.depthNear>0&&(_e=m.depthNear),m.depthFar>0&&(Ae=m.depthFar)),H.near=I.near=R.near=_e,H.far=I.far=R.far=Ae,(L!==H.near||B!==H.far)&&(i.updateRenderState({depthNear:H.near,depthFar:H.far}),L=H.near,B=H.far),H.layers.mask=$.layers.mask|6,R.layers.mask=H.layers.mask&-5,I.layers.mask=H.layers.mask&-3;const Ue=$.parent,Se=H.cameras;X(H,Ue);for(let Fe=0;Fe<Se.length;Fe++)X(Se[Fe],Ue);H.projectionMatrix.copy(R.projectionMatrix),H.projectionMatrixInverse.copy(R.projectionMatrixInverse),D===null&&$.isPerspectiveCamera&&(D={camera:$,fov:$.fov,zoom:$.zoom}),j($,H,Ue)};function j($,_e,Ae){Ae===null?$.matrix.copy(_e.matrixWorld):($.matrix.copy(Ae.matrixWorld),$.matrix.invert(),$.matrix.multiply(_e.matrixWorld)),$.matrix.decompose($.position,$.quaternion,$.scale),$.updateMatrixWorld(!0),$.projectionMatrix.copy(_e.projectionMatrix),$.projectionMatrixInverse.copy(_e.projectionMatrixInverse),$.isPerspectiveCamera&&($.fov=ir*2*Math.atan(1/$.projectionMatrix.elements[5]),$.zoom=1)}this.getCamera=function(){return H},this.getFoveation=function(){if(!(f===null&&u===null))return l},this.setFoveation=function($){l=$,f!==null&&(f.fixedFoveation=$),u!==null&&u.fixedFoveation!==void 0&&(u.fixedFoveation=$)},this.hasDepthSensing=function(){return m.texture!==null},this.getDepthSensingMesh=function(){return m.getMesh(H)},this.getCameraTexture=function($){return g[$]};let te=null;function Ee($,_e){if(h=_e.getViewerPose(c||a),p=_e,h!==null){const Ae=h.views;u!==null&&(e.setRenderTargetFramebuffer(y,u.framebuffer),e.setRenderTarget(y));let Ue=!1;Ae.length!==H.cameras.length&&(H.cameras.length=0,Ue=!0);for(let He=0;He<Ae.length;He++){const nt=Ae[He];let rt=null;if(u!==null)rt=u.getViewport(nt);else{const ue=d.getViewSubImage(f,nt);rt=ue.viewport,He===0&&(e.setRenderTargetTextures(y,ue.colorTexture,ue.depthStencilTexture),e.setRenderTarget(y))}let ee=U[He];ee===void 0&&(ee=new pn,ee.layers.enable(He),ee.viewport=new Lt,U[He]=ee),ee.matrix.fromArray(nt.transform.matrix),ee.matrix.decompose(ee.position,ee.quaternion,ee.scale),ee.projectionMatrix.fromArray(nt.projectionMatrix),ee.projectionMatrixInverse.copy(ee.projectionMatrix).invert(),ee.viewport.set(rt.x,rt.y,rt.width,rt.height),He===0&&(H.matrix.copy(ee.matrix),H.matrix.decompose(H.position,H.quaternion,H.scale)),Ue===!0&&H.cameras.push(ee)}const Se=i.enabledFeatures;if(Se&&Se.includes("depth-sensing")&&i.depthUsage=="gpu-optimized"&&v){d=n.getBinding();const He=d.getDepthInformation(Ae[0]);He&&He.isValid&&He.texture&&m.init(He,i.renderState)}if(Se&&Se.includes("camera-access")&&v){e.state.unbindTexture(),d=n.getBinding();for(let He=0;He<Ae.length;He++){const nt=Ae[He].camera;if(nt){let rt=g[nt];rt||(rt=new Fu,g[nt]=rt);const ee=d.getCameraImage(nt);rt.sourceTexture=ee}}}}for(let Ae=0;Ae<E.length;Ae++){const Ue=T[Ae],Se=E[Ae];Ue!==null&&Se!==void 0&&Se.update(Ue,_e,c||a)}te&&te($,_e),_e.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:_e}),p=null}const Be=new ju;Be.setAnimationLoop(Ee),this.setAnimationLoop=function($){te=$},this.dispose=function(){}}}const Hv=new dt,cd=new $e;cd.set(-1,0,0,0,1,0,0,0,1);function Gv(s,e){function t(m,g){m.matrixAutoUpdate===!0&&m.updateMatrix(),g.value.copy(m.matrix)}function n(m,g){g.color.getRGB(m.fogColor.value,Yu(s)),g.isFog?(m.fogNear.value=g.near,m.fogFar.value=g.far):g.isFogExp2&&(m.fogDensity.value=g.density)}function i(m,g,_,w,y){g.isNodeMaterial?g.uniformsNeedUpdate=!1:g.isMeshBasicMaterial?r(m,g):g.isMeshLambertMaterial?(r(m,g),g.envMap&&(m.envMapIntensity.value=g.envMapIntensity)):g.isMeshToonMaterial?(r(m,g),d(m,g)):g.isMeshPhongMaterial?(r(m,g),h(m,g),g.envMap&&(m.envMapIntensity.value=g.envMapIntensity)):g.isMeshStandardMaterial?(r(m,g),f(m,g),g.isMeshPhysicalMaterial&&u(m,g,y)):g.isMeshMatcapMaterial?(r(m,g),p(m,g)):g.isMeshDepthMaterial?r(m,g):g.isMeshDistanceMaterial?(r(m,g),v(m,g)):g.isMeshNormalMaterial?r(m,g):g.isLineBasicMaterial?(a(m,g),g.isLineDashedMaterial&&o(m,g)):g.isPointsMaterial?l(m,g,_,w):g.isSpriteMaterial?c(m,g):g.isShadowMaterial?(m.color.value.copy(g.color),m.opacity.value=g.opacity):g.isShaderMaterial&&(g.uniformsNeedUpdate=!1)}function r(m,g){m.opacity.value=g.opacity,g.color&&m.diffuse.value.copy(g.color),g.emissive&&m.emissive.value.copy(g.emissive).multiplyScalar(g.emissiveIntensity),g.map&&(m.map.value=g.map,t(g.map,m.mapTransform)),g.alphaMap&&(m.alphaMap.value=g.alphaMap,t(g.alphaMap,m.alphaMapTransform)),g.bumpMap&&(m.bumpMap.value=g.bumpMap,t(g.bumpMap,m.bumpMapTransform),m.bumpScale.value=g.bumpScale,g.side===dn&&(m.bumpScale.value*=-1)),g.normalMap&&(m.normalMap.value=g.normalMap,t(g.normalMap,m.normalMapTransform),m.normalScale.value.copy(g.normalScale),g.side===dn&&m.normalScale.value.negate()),g.displacementMap&&(m.displacementMap.value=g.displacementMap,t(g.displacementMap,m.displacementMapTransform),m.displacementScale.value=g.displacementScale,m.displacementBias.value=g.displacementBias),g.emissiveMap&&(m.emissiveMap.value=g.emissiveMap,t(g.emissiveMap,m.emissiveMapTransform)),g.specularMap&&(m.specularMap.value=g.specularMap,t(g.specularMap,m.specularMapTransform)),g.alphaTest>0&&(m.alphaTest.value=g.alphaTest);const _=e.get(g),w=_.envMap,y=_.envMapRotation;w&&(m.envMap.value=w,m.envMapRotation.value.setFromMatrix4(Hv.makeRotationFromEuler(y)).transpose(),w.isCubeTexture&&w.isRenderTargetTexture===!1&&m.envMapRotation.value.premultiply(cd),m.reflectivity.value=g.reflectivity,m.ior.value=g.ior,m.refractionRatio.value=g.refractionRatio),g.lightMap&&(m.lightMap.value=g.lightMap,m.lightMapIntensity.value=g.lightMapIntensity,t(g.lightMap,m.lightMapTransform)),g.aoMap&&(m.aoMap.value=g.aoMap,m.aoMapIntensity.value=g.aoMapIntensity,t(g.aoMap,m.aoMapTransform))}function a(m,g){m.diffuse.value.copy(g.color),m.opacity.value=g.opacity,g.map&&(m.map.value=g.map,t(g.map,m.mapTransform))}function o(m,g){m.dashSize.value=g.dashSize,m.totalSize.value=g.dashSize+g.gapSize,m.scale.value=g.scale}function l(m,g,_,w){m.diffuse.value.copy(g.color),m.opacity.value=g.opacity,m.size.value=g.size*_,m.scale.value=w*.5,g.map&&(m.map.value=g.map,t(g.map,m.uvTransform)),g.alphaMap&&(m.alphaMap.value=g.alphaMap,t(g.alphaMap,m.alphaMapTransform)),g.alphaTest>0&&(m.alphaTest.value=g.alphaTest)}function c(m,g){m.diffuse.value.copy(g.color),m.opacity.value=g.opacity,m.rotation.value=g.rotation,g.map&&(m.map.value=g.map,t(g.map,m.mapTransform)),g.alphaMap&&(m.alphaMap.value=g.alphaMap,t(g.alphaMap,m.alphaMapTransform)),g.alphaTest>0&&(m.alphaTest.value=g.alphaTest)}function h(m,g){m.specular.value.copy(g.specular),m.shininess.value=Math.max(g.shininess,1e-4)}function d(m,g){g.gradientMap&&(m.gradientMap.value=g.gradientMap)}function f(m,g){m.metalness.value=g.metalness,g.metalnessMap&&(m.metalnessMap.value=g.metalnessMap,t(g.metalnessMap,m.metalnessMapTransform)),m.roughness.value=g.roughness,g.roughnessMap&&(m.roughnessMap.value=g.roughnessMap,t(g.roughnessMap,m.roughnessMapTransform)),g.envMap&&(m.envMapIntensity.value=g.envMapIntensity)}function u(m,g,_){m.ior.value=g.ior,g.diffuseRoughness>0&&(m.diffuseRoughness.value=g.diffuseRoughness,g.diffuseRoughnessMap&&(m.diffuseRoughnessMap.value=g.diffuseRoughnessMap,t(g.diffuseRoughnessMap,m.diffuseRoughnessMapTransform))),g.sheen>0&&(m.sheenColor.value.copy(g.sheenColor).multiplyScalar(g.sheen),m.sheenRoughness.value=g.sheenRoughness,g.sheenColorMap&&(m.sheenColorMap.value=g.sheenColorMap,t(g.sheenColorMap,m.sheenColorMapTransform)),g.sheenRoughnessMap&&(m.sheenRoughnessMap.value=g.sheenRoughnessMap,t(g.sheenRoughnessMap,m.sheenRoughnessMapTransform))),g.clearcoat>0&&(m.clearcoat.value=g.clearcoat,m.clearcoatRoughness.value=g.clearcoatRoughness,g.clearcoatMap&&(m.clearcoatMap.value=g.clearcoatMap,t(g.clearcoatMap,m.clearcoatMapTransform)),g.clearcoatRoughnessMap&&(m.clearcoatRoughnessMap.value=g.clearcoatRoughnessMap,t(g.clearcoatRoughnessMap,m.clearcoatRoughnessMapTransform)),g.clearcoatNormalMap&&(m.clearcoatNormalMap.value=g.clearcoatNormalMap,t(g.clearcoatNormalMap,m.clearcoatNormalMapTransform),m.clearcoatNormalScale.value.copy(g.clearcoatNormalScale),g.side===dn&&m.clearcoatNormalScale.value.negate())),g.dispersion>0&&(m.dispersion.value=g.dispersion),g.retroreflectivity>0&&(m.retroreflectivity.value=g.retroreflectivity),g.iridescence>0&&(m.iridescence.value=g.iridescence,m.iridescenceIOR.value=g.iridescenceIOR,m.iridescenceThicknessMinimum.value=g.iridescenceThicknessMinimum,m.iridescenceThicknessMaximum.value=g.iridescenceThicknessMaximum,g.iridescenceMap&&(m.iridescenceMap.value=g.iridescenceMap,t(g.iridescenceMap,m.iridescenceMapTransform)),g.iridescenceThicknessMap&&(m.iridescenceThicknessMap.value=g.iridescenceThicknessMap,t(g.iridescenceThicknessMap,m.iridescenceThicknessMapTransform))),g.transmission>0&&(m.transmission.value=g.transmission,m.transmissionSamplerMap.value=_.texture,m.transmissionSamplerSize.value.set(_.width,_.height),g.transmissionMap&&(m.transmissionMap.value=g.transmissionMap,t(g.transmissionMap,m.transmissionMapTransform)),m.thickness.value=g.thickness,g.thicknessMap&&(m.thicknessMap.value=g.thicknessMap,t(g.thicknessMap,m.thicknessMapTransform)),m.attenuationDistance.value=g.attenuationDistance,m.attenuationColor.value.copy(g.attenuationColor)),g.anisotropy>0&&(m.anisotropyVector.value.set(g.anisotropy*Math.cos(g.anisotropyRotation),g.anisotropy*Math.sin(g.anisotropyRotation)),g.anisotropyMap&&(m.anisotropyMap.value=g.anisotropyMap,t(g.anisotropyMap,m.anisotropyMapTransform))),m.specularIntensity.value=g.specularIntensity,m.specularColor.value.copy(g.specularColor),g.specularColorMap&&(m.specularColorMap.value=g.specularColorMap,t(g.specularColorMap,m.specularColorMapTransform)),g.specularIntensityMap&&(m.specularIntensityMap.value=g.specularIntensityMap,t(g.specularIntensityMap,m.specularIntensityMapTransform))}function p(m,g){g.matcap&&(m.matcap.value=g.matcap)}function v(m,g){const _=e.get(g).light;m.referencePosition.value.setFromMatrixPosition(_.matrixWorld),m.nearDistance.value=_.shadow.camera.near,m.farDistance.value=_.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:i}}function Vv(s,e,t,n){let i={},r={};function a(_,w){const y=w.program;n.uniformBlockBinding(_,y,i[_.id])}function o(_,w){let y=i[_.id];y===void 0&&(p(_),y=l(_),i[_.id]=y,_.addEventListener("dispose",m));const E=w.program;n.updateUBOMapping(_,E);const T=e.render.frame;r[_.id]!==T&&(c(_),r[_.id]=T)}function l(_){const w=s.createBuffer(),y=_.__size,E=_.usage;return s.bindBuffer(s.UNIFORM_BUFFER,w),s.bufferData(s.UNIFORM_BUFFER,y,E),s.bindBuffer(s.UNIFORM_BUFFER,null),w}function c(_){const w=i[_.id],y=_.uniforms,E=_.__cache;s.bindBuffer(s.UNIFORM_BUFFER,w);for(let T=0,x=y.length;T<x;T++){const b=y[T];if(Array.isArray(b))for(let D=0,R=b.length;D<R;D++)h(b[D],T,D,E);else h(b,T,0,E)}s.bindBuffer(s.UNIFORM_BUFFER,null)}function h(_,w,y,E){if(f(_,w,y,E)===!0){const T=_.__offset,x=_.value;if(Array.isArray(x)){let b=0;for(let D=0;D<x.length;D++){const R=x[D],I=v(R,!0);d(R,_.__data,b),b+=I.storage/Float32Array.BYTES_PER_ELEMENT}}else d(x,_.__data,0);s.bufferSubData(s.UNIFORM_BUFFER,T,_.__data)}}function d(_,w,y){typeof _=="number"||typeof _=="boolean"?w[y]=_:_.isMatrix3?(w[y]=_.elements[0],w[y+1]=_.elements[1],w[y+2]=_.elements[2],w[y+3]=0,w[y+4]=_.elements[3],w[y+5]=_.elements[4],w[y+6]=_.elements[5],w[y+7]=0,w[y+8]=_.elements[6],w[y+9]=_.elements[7],w[y+10]=_.elements[8],w[y+11]=0):ArrayBuffer.isView(_)?w.set(_.subarray(0,w.length-y),y):_.toArray(w,y)}function f(_,w,y,E){const T=_.value,x=w+"_"+y;if(Array.isArray(T)){E[x]===void 0&&(E[x]=[]);const b=E[x];let D=!1;for(let R=0;R<T.length;R++)u(T[R],b,R)===!0&&(D=!0);return D}return u(T,E,x)}function u(_,w,y){if(w[y]===void 0)return typeof _=="number"||typeof _=="boolean"?w[y]=_:ArrayBuffer.isView(_)?w[y]=_.slice():w[y]=_.clone(),!0;{const E=w[y];if(typeof _=="number"||typeof _=="boolean"){if(E!==_)return w[y]=_,!0}else{if(ArrayBuffer.isView(_))return!0;if(E.equals(_)===!1)return E.copy(_),!0}}return!1}function p(_){const w=_.uniforms;let y=0;const E=16;for(let x=0,b=w.length;x<b;x++){const D=Array.isArray(w[x])?w[x]:[w[x]];for(let R=0,I=D.length;R<I;R++){const U=D[R],H=Array.isArray(U.value)?U.value:[U.value],L=Array.isArray(w[x])||Array.isArray(U.value);let B=y;for(let G=0,ie=H.length;G<ie;G++){const X=H[G],j=v(X,L),te=y%E,Ee=te%j.boundary,Be=te+Ee;y+=Ee,Be!==0&&E-Be<j.storage&&(y+=E-Be),G===0&&(B=y),y+=j.storage}const q=U.type==="int"?Int32Array:U.type==="uint"?Uint32Array:Float32Array;U.__data=new q((y-B)/Float32Array.BYTES_PER_ELEMENT),U.__offset=B}}const T=y%E;return T>0&&(y+=E-T),_.__size=y,_.__cache={},this}function v(_,w){const y={boundary:0,storage:0};return typeof _=="number"||typeof _=="boolean"?(y.boundary=4,y.storage=4):_.isVector2?(y.boundary=8,y.storage=8):_.isVector3||_.isColor?(y.boundary=16,y.storage=12):_.isVector4?(y.boundary=16,y.storage=16):_.isMatrix3?(y.boundary=16,y.storage=48):_.isMatrix4?(y.boundary=16,y.storage=64):_.isTexture?Ve("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(_)?(y.boundary=16,y.storage=_.byteLength):Ve("WebGLRenderer: Unsupported uniform value type.",_),w===!0&&(y.boundary=16,y.storage=Math.ceil(y.storage/16)*16),y}function m(_){const w=_.target;w.removeEventListener("dispose",m),s.deleteBuffer(i[w.id]),delete i[w.id],delete r[w.id]}function g(){for(const _ in i)s.deleteBuffer(i[_]);i={},r={}}return{bind:a,update:o,dispose:g}}const Wv=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);let On=null;function Xv(){return On===null&&(On=new dr(Wv,16,16,Fi,on),On.name="DFG_LUT",On.minFilter=Yt,On.magFilter=Yt,On.wrapS=ri,On.wrapT=ri,On.generateMipmaps=!1,On.needsUpdate=!0),On}class qv{constructor(e={}){const{canvas:t=_f(),context:n=null,depth:i=!0,stencil:r=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:d=!1,reversedDepthBuffer:f=!1,outputBufferType:u=bn}=e;this.isWebGLRenderer=!0;let p;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");p=n.getContextAttributes().alpha}else p=a;const v=u,m=new Set([Xl,Wl,Vl]),g=new Set([bn,Yn,tr,ps,Bl,Hl]),_=new Uint32Array(4),w=new Int32Array(4),y={textures:[],min:[],max:[],resolution:[]};let E=null,T=null;const x=[],b=[];let D=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=Xn,this.toneMappingExposure=1,this.transmissionResolutionScale=1;const R=this;let I=!1,U=null,H=null,L=null,B=null;this._outputColorSpace=Sn;let q=0,G=0,ie=null,X=-1,j=null;const te=new Lt,Ee=new Lt;let Be=null;const $=new Re(0);let _e=0,Ae=t.width,Ue=t.height,Se=1,Fe=null,Pt=null;const He=new Lt(0,0,Ae,Ue),nt=new Lt(0,0,Ae,Ue);let rt=!1;const ee=new sr,ue=new jl;let le=!1,Te=!1;const ve=new dt,Je=new C,Ie=new Lt,at={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let ot=!1;function _t(){return ie===null?Se:1}let k=n;function kt(S,N){return t.getContext(S,N)}let it,Et,me,Nt,Oe,We,A,M,O,se,Q,ce,ge,Z,K,de,P,J,Y,fe,ae,he,Ne;try{const S={alpha:!0,depth:i,stencil:r,antialias:o,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:h,failIfMajorPerformanceCaveat:d};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${Dl}`),t.addEventListener("webglcontextlost",ke,!1),t.addEventListener("webglcontextrestored",je,!1),t.addEventListener("webglcontextcreationerror",be,!1),k===null){const N="webgl2";if(k=kt(N,S),k===null)throw kt(N)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}et()}catch(S){throw t.removeEventListener("webglcontextlost",ke,!1),t.removeEventListener("webglcontextrestored",je,!1),t.removeEventListener("webglcontextcreationerror",be,!1),ft("WebGLRenderer: "+S.message),S}function et(){it=new Zg(k),it.init(),ae=new Uv(k,it),Et=new Og(k,it,e,ae),me=new Nv(k,it),Et.reversedDepthBuffer&&f&&me.buffers.depth.setReversed(!0),H=k.createFramebuffer(),L=k.createFramebuffer(),B=k.createFramebuffer(),Nt=new Qg(k),Oe=new Mv,We=new kv(k,it,me,Oe,Et,ae,Nt),A=new $g(R),M=new e0(k),he=new Ug(k,M),O=new Kg(k,M,Nt,he),se=new ex(k,O,M,he,Nt),J=new jg(k,Et,We),K=new zg(Oe),Q=new _v(R,A,it,Et,he,K),ce=new Gv(R,Oe),ge=new Sv,Z=new Rv(it),P=new kg(R,A,me,se,p,l),de=new Iv(R,se,Et),Ne=new Vv(k,Nt,Et,me),Y=new Fg(k,it,Nt),fe=new Jg(k,it,Nt),Nt.programs=Q.programs,R.capabilities=Et,R.extensions=it,R.properties=Oe,R.renderLists=ge,R.shadowMap=de,R.state=me,R.info=Nt}v!==bn&&(D=new nx(v,t.width,t.height,o,i,r));const re=new Bv(R,k);this.xr=re,this.getContext=function(){return k},this.getContextAttributes=function(){return k.getContextAttributes()},this.forceContextLoss=function(){const S=it.get("WEBGL_lose_context");S&&S.loseContext()},this.forceContextRestore=function(){const S=it.get("WEBGL_lose_context");S&&S.restoreContext()},this.getPixelRatio=function(){return Se},this.setPixelRatio=function(S){S!==void 0&&(Se=S,this.setSize(Ae,Ue,!1))},this.getSize=function(S){return S.set(Ae,Ue)},this.setSize=function(S,N,V=!0){if(re.isPresenting){Ve("WebGLRenderer: Can't change size while VR device is presenting.");return}Ae=S,Ue=N,t.width=Math.floor(S*Se),t.height=Math.floor(N*Se),V===!0&&(t.style.width=S+"px",t.style.height=N+"px"),D!==null&&D.setSize(t.width,t.height),this.setViewport(0,0,S,N)},this.getDrawingBufferSize=function(S){return S.set(Ae*Se,Ue*Se).floor()},this.setDrawingBufferSize=function(S,N,V){Ae=S,Ue=N,Se=V,t.width=Math.floor(S*V),t.height=Math.floor(N*V),this.setViewport(0,0,S,N)},this.setEffects=function(S){if(v===bn){ft("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(S){for(let N=0;N<S.length;N++)if(S[N].isOutputPass===!0){Ve("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}D.setEffects(S||[])},this.getCurrentViewport=function(S){return S.copy(te)},this.getViewport=function(S){return S.copy(He)},this.setViewport=function(S,N,V,F){S.isVector4?He.set(S.x,S.y,S.z,S.w):He.set(S,N,V,F),me.viewport(te.copy(He).multiplyScalar(_t()).round())},this.getScissor=function(S){return S.copy(nt)},this.setScissor=function(S,N,V,F){S.isVector4?nt.set(S.x,S.y,S.z,S.w):nt.set(S,N,V,F),me.scissor(Ee.copy(nt).multiplyScalar(_t()).round())},this.getScissorTest=function(){return rt},this.setScissorTest=function(S){me.setScissorTest(rt=S)},this.setOpaqueSort=function(S){Fe=S},this.setTransparentSort=function(S){Pt=S},this.getClearColor=function(S){return S.copy(P.getClearColor())},this.setClearColor=function(){P.setClearColor(...arguments)},this.getClearAlpha=function(){return P.getClearAlpha()},this.setClearAlpha=function(){P.setClearAlpha(...arguments)},this.clear=function(S=!0,N=!0,V=!0){let F=0;if(S){let z=!1;if(ie!==null){const xe=ie.texture.format;z=m.has(xe)}if(z){const xe=ie.texture.type,Ce=g.has(xe),pe=P.getClearColor(),we=P.getClearAlpha(),De=pe.r,Ze=pe.g,lt=pe.b;Ce?(_[0]=De,_[1]=Ze,_[2]=lt,_[3]=we,k.clearBufferuiv(k.COLOR,0,_)):(w[0]=De,w[1]=Ze,w[2]=lt,w[3]=we,k.clearBufferiv(k.COLOR,0,w))}else F|=k.COLOR_BUFFER_BIT}N&&(F|=k.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),V&&(F|=k.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),F!==0&&k.clear(F)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(S){S.setRenderer(this),U=S},this.dispose=function(){t.removeEventListener("webglcontextlost",ke,!1),t.removeEventListener("webglcontextrestored",je,!1),t.removeEventListener("webglcontextcreationerror",be,!1),P.dispose(),ge.dispose(),Z.dispose(),We.dispose(),Oe.dispose(),A.dispose(),se.dispose(),O.dispose(),he.dispose(),Ne.dispose(),Q.dispose(),re.dispose(),re.removeEventListener("sessionstart",yc),re.removeEventListener("sessionend",Sc),Ei.stop()};function ke(S){S.preventDefault(),pa("WebGLRenderer: Context Lost."),I=!0}function je(){pa("WebGLRenderer: Context Restored."),I=!1;const S=Nt.autoReset,N=de.enabled,V=de.autoUpdate,F=de.needsUpdate,z=de.type;et(),Nt.autoReset=S,de.enabled=N,de.autoUpdate=V,de.needsUpdate=F,de.type=z}function be(S){ft("WebGLRenderer: A WebGL context could not be created. Reason: ",S.statusMessage)}function St(S){const N=S.target;N.removeEventListener("dispose",St),Wt(N)}function Wt(S){hi(S),Oe.remove(S)}function hi(S){const N=Oe.get(S).programs;N!==void 0&&(N.forEach(function(V){Q.releaseProgram(V)}),S.isShaderMaterial&&Q.releaseShaderCache(S))}this.renderBufferDirect=function(S,N,V,F,z,xe){N===null&&(N=at);const Ce=z.isMesh&&z.matrixWorld.determinantAffine()<0,pe=Ud(S,N,V,F,z);me.setMaterial(F,Ce);let we=V.index,De=1;if(F.wireframe===!0){if(we=O.getWireframeAttribute(V),we===void 0)return;De=2}const Ze=V.drawRange,lt=V.attributes.position;let Pe=Ze.start*De,ct=(Ze.start+Ze.count)*De;xe!==null&&(Pe=Math.max(Pe,xe.start*De),ct=Math.min(ct,(xe.start+xe.count)*De)),we!==null?(Pe=Math.max(Pe,0),ct=Math.min(ct,we.count)):lt!=null&&(Pe=Math.max(Pe,0),ct=Math.min(ct,lt.count));const Ut=ct-Pe;if(Ut<0||Ut===1/0)return;he.setup(z,F,pe,V,we);let Ct,At=Y;if(we!==null&&(Ct=M.get(we),At=fe,At.setIndex(Ct)),z.isMesh)F.wireframe===!0?(me.setLineWidth(F.wireframeLinewidth*_t()),At.setMode(k.LINES)):At.setMode(k.TRIANGLES);else if(z.isLine){let jt=F.linewidth;jt===void 0&&(jt=1),me.setLineWidth(jt*_t()),z.isLineSegments?At.setMode(k.LINES):z.isLineLoop?At.setMode(k.LINE_LOOP):At.setMode(k.LINE_STRIP)}else z.isPoints?At.setMode(k.POINTS):z.isSprite&&At.setMode(k.TRIANGLES);if(z.isBatchedMesh)if(it.get("WEBGL_multi_draw"))At.renderMultiDraw(z._multiDrawStarts,z._multiDrawCounts,z._multiDrawCount);else{const jt=z._multiDrawStarts,Le=z._multiDrawCounts,cn=z._multiDrawCount,Mt=we?M.get(we).bytesPerElement:1,Ai=Oe.get(F).currentProgram.getUniforms();for(let en=0;en<cn;en++)Ai.setValue(k,"_gl_DrawID",en),At.render(jt[en]/Mt,Le[en])}else if(z.isInstancedMesh)At.renderInstances(Pe,Ut,z.count);else if(V.isInstancedBufferGeometry){const jt=V._maxInstanceCount!==void 0?V._maxInstanceCount:1/0,Le=Math.min(V.instanceCount,jt);At.renderInstances(Pe,Ut,Le)}else At.render(Pe,Ut)};function Mc(S,N,V,F){U!==null&&S.isNodeMaterial&&U.setObject(F,S),le===!0&&K.setState(S,V,!1),S.transparent===!0&&S.side===Nn&&S.forceSinglePass===!1?(S.side=dn,S.needsUpdate=!0,Ts(S,N,F),S.side=Ui,S.needsUpdate=!0,Ts(S,N,F),S.side=Nn):Ts(S,N,F)}this.compile=function(S,N,V=null){V===null&&(V=S),U!==null&&U.renderStart(S,N,V),T=Z.get(V),T.init(N),b.push(T),V.traverseVisible(function(z){z.isLight&&z.layers.test(N.layers)&&(T.pushLight(z),z.castShadow&&T.pushShadow(z))}),S!==V&&S.traverseVisible(function(z){z.isLight&&z.layers.test(N.layers)&&(T.pushLight(z),z.castShadow&&T.pushShadow(z))}),T.setupLights(),U!==null&&U.updateLights(T.state.lightsArray),Te=this.localClippingEnabled,le=K.init(this.clippingPlanes,Te),le===!0&&K.setGlobalState(this.clippingPlanes,N),U!==null&&de.render(T.state.shadowsArray,V,N);const F=new Set;return S.traverse(function(z){if(!(z.isMesh||z.isPoints||z.isLine||z.isSprite))return;const xe=z.material;if(xe)if(Array.isArray(xe))for(let Ce=0;Ce<xe.length;Ce++){const pe=xe[Ce];Mc(pe,V,N,z),F.add(pe)}else Mc(xe,V,N,z),F.add(xe)}),T=b.pop(),U!==null&&U.renderEnd(),F},this.compileAsync=function(S,N,V=null){const F=this.compile(S,N,V);return new Promise(z=>{function xe(){if(F.forEach(function(Ce){const we=Oe.get(Ce).currentProgram;(we===void 0||we.isReady())&&F.delete(Ce)}),F.size===0){z(S);return}setTimeout(xe,10)}it.get("KHR_parallel_shader_compile")!==null?xe():setTimeout(xe,10)})};let ka=null;function Nd(S){ka&&ka(S)}function yc(){Ei.stop()}function Sc(){Ei.start()}const Ei=new ju;Ei.setAnimationLoop(Nd),typeof self<"u"&&Ei.setContext(self),this.setAnimationLoop=function(S){ka=S,re.setAnimationLoop(S),S===null?Ei.stop():Ei.start()},re.addEventListener("sessionstart",yc),re.addEventListener("sessionend",Sc),this.render=function(S,N){if(N!==void 0&&N.isCamera!==!0){ft("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(I===!0)return;U!==null&&U.renderStart(S,N);const V=re.enabled===!0&&re.isPresenting===!0,F=D!==null&&(ie===null||V)&&D.begin(R,ie);if(S.matrixWorldAutoUpdate===!0&&S.updateMatrixWorld(),N.parent===null&&N.matrixWorldAutoUpdate===!0&&N.updateMatrixWorld(),re.enabled===!0&&re.isPresenting===!0&&(D===null||D.isCompositing()===!1)&&(re.cameraAutoUpdate===!0&&re.updateCamera(N),N=re.getCamera()),S.isScene===!0&&S.onBeforeRender(R,S,N,ie),T=Z.get(S,b.length),T.init(N),T.state.textureUnits=We.getTextureUnits(),b.push(T),ve.multiplyMatrices(N.projectionMatrix,N.matrixWorldInverse),N.isArrayCamera?ue.setFromArrayCamera(N):ee.setFromProjectionMatrix(ve,Un,N.reversedDepth),Te=this.localClippingEnabled,le=K.init(this.clippingPlanes,Te),E=ge.get(S,x.length),E.init(),x.push(E),this.info.render.frame++,re.enabled===!0&&re.isPresenting===!0){const Ce=R.xr.getDepthSensingMesh();Ce!==null&&Ua(Ce,N,-1/0,R.sortObjects)}Ua(S,N,0,R.sortObjects),E.finish(),U!==null&&U.updateLights(T.state.lightsArray),R.sortObjects===!0&&E.sort(Fe,Pt),ot=re.enabled===!1||re.isPresenting===!1||re.hasDepthSensing()===!1,ot&&P.addToRenderList(E,S),this.info.autoReset===!0&&this.info.reset(),le===!0&&K.beginShadows();const z=T.state.shadowsArray;if(de.render(z,S,N),le===!0&&K.endShadows(),(F&&D.hasRenderPass())===!1){const Ce=E.opaque,pe=E.transmissive;if(T.setupLights(),N.isArrayCamera){const we=N.cameras;if(pe.length>0)for(let De=0,Ze=we.length;De<Ze;De++){const lt=we[De];wc(Ce,pe,S,lt)}ot&&P.render(S);for(let De=0,Ze=we.length;De<Ze;De++){const lt=we[De];bc(E,S,lt,lt.viewport)}}else pe.length>0&&wc(Ce,pe,S,N),ot&&P.render(S),bc(E,S,N)}ie!==null&&G===0&&(We.updateMultisampleRenderTarget(ie),We.updateRenderTargetMipmap(ie)),F&&D.end(R),S.isScene===!0&&S.onAfterRender(R,S,N),he.resetDefaultState(),X=-1,j=null,b.pop(),b.length>0?(T=b[b.length-1],We.setTextureUnits(T.state.textureUnits),le===!0&&K.setGlobalState(R.clippingPlanes,T.state.camera)):T=null,x.pop(),x.length>0?E=x[x.length-1]:E=null,U!==null&&U.renderEnd()};function Ua(S,N,V,F){if(S.visible===!1)return;if(S.layers.test(N.layers)){if(S.isGroup)V=S.renderOrder;else if(S.isLOD)S.autoUpdate===!0&&S.update(N);else if(S.isLight)T.pushLight(S),S.castShadow&&T.pushShadow(S);else if(S.isSprite){const Ce=N.isArrayCamera?ue:ee;if(!S.frustumCulled||S.intersectsFrustum(Ce)){F&&Ie.setFromMatrixPosition(S.matrixWorld).applyMatrix4(ve);const pe=se.update(S),we=S.material;we.visible&&E.push(S,pe,we,V,Ie.z,null,N)}}else if(S.isMesh||S.isLine||S.isPoints){const Ce=N.isArrayCamera?ue:ee;if(!S.frustumCulled||S.intersectsFrustum(Ce)){const pe=se.update(S),we=S.material;if(F&&(S.boundingSphere!==void 0?(S.boundingSphere===null&&S.computeBoundingSphere(),Ie.copy(S.boundingSphere.center)):(pe.boundingSphere===null&&pe.computeBoundingSphere(),Ie.copy(pe.boundingSphere.center)),Ie.applyMatrix4(S.matrixWorld).applyMatrix4(ve)),Array.isArray(we)){const De=pe.groups;for(let Ze=0,lt=De.length;Ze<lt;Ze++){const Pe=De[Ze],ct=we[Pe.materialIndex];ct&&ct.visible&&E.push(S,pe,ct,V,Ie.z,Pe,N)}}else we.visible&&E.push(S,pe,we,V,Ie.z,null,N)}}}const xe=S.children;for(let Ce=0,pe=xe.length;Ce<pe;Ce++)Ua(xe[Ce],N,V,F)}function bc(S,N,V,F){const{opaque:z,transmissive:xe,transparent:Ce}=S;T.setupLightsView(V),le===!0&&K.setGlobalState(R.clippingPlanes,V),F&&me.viewport(te.copy(F)),z.length>0&&xr(z,N,V),xe.length>0&&xr(xe,N,V),Ce.length>0&&xr(Ce,N,V),me.buffers.depth.setTest(!0),me.buffers.depth.setMask(!0),me.buffers.color.setMask(!0),me.setPolygonOffset(!1)}function wc(S,N,V,F){if((V.isScene===!0?V.overrideMaterial:null)!==null)return;if(T.state.transmissionRenderTarget[F.id]===void 0){const Pe=it.has("EXT_color_buffer_half_float")||it.has("EXT_color_buffer_float");T.state.transmissionRenderTarget[F.id]=new $t(1,1,{generateMipmaps:!0,type:Pe?on:bn,minFilter:Gn,samples:Math.max(4,Et.samples),stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:ht.workingColorSpace})}const xe=T.state.transmissionRenderTarget[F.id],Ce=F.viewport||te;xe.setSize(Ce.z*R.transmissionResolutionScale,Ce.w*R.transmissionResolutionScale);const pe=R.getRenderTarget(),we=R.getActiveCubeFace(),De=R.getActiveMipmapLevel();R.setRenderTarget(xe),R.getClearColor($),_e=R.getClearAlpha(),_e<1&&R.setClearColor(16777215,.5),R.clear(),ot&&P.render(V);const Ze=R.toneMapping;R.toneMapping=Xn;const lt=F.viewport;if(F.viewport!==void 0&&(F.viewport=void 0),T.setupLightsView(F),le===!0&&K.setGlobalState(R.clippingPlanes,F),xr(S,V,F),We.updateMultisampleRenderTarget(xe),We.updateRenderTargetMipmap(xe),it.has("WEBGL_multisampled_render_to_texture")===!1){let Pe=!1;for(let ct=0,Ut=N.length;ct<Ut;ct++){const Ct=N[ct],{object:At,geometry:jt,material:Le,group:cn}=Ct;if(Le.side===Nn&&At.layers.test(F.layers)){const Mt=Le.side;Le.side=dn,Le.needsUpdate=!0,Tc(At,V,F,jt,Le,cn),Le.side=Mt,Le.needsUpdate=!0,Pe=!0}}Pe===!0&&(We.updateMultisampleRenderTarget(xe),We.updateRenderTargetMipmap(xe))}R.setRenderTarget(pe,we,De),R.setClearColor($,_e),lt!==void 0&&(F.viewport=lt),R.toneMapping=Ze}function xr(S,N,V){const F=N.isScene===!0?N.overrideMaterial:null;for(let z=0,xe=S.length;z<xe;z++){const Ce=S[z],{object:pe,geometry:we,group:De}=Ce;let Ze=Ce.material;Ze.allowOverride===!0&&F!==null&&(Ze=F),pe.layers.test(V.layers)&&Tc(pe,N,V,we,Ze,De)}}function Tc(S,N,V,F,z,xe){U!==null&&z.isNodeMaterial&&U.setObject(S,z),S.onBeforeRender(R,N,V,F,z,xe),S.modelViewMatrix.multiplyMatrices(V.matrixWorldInverse,S.matrixWorld),S.normalMatrix.getNormalMatrix(S.modelViewMatrix),z.onBeforeRender(R,N,V,F,S,xe),z.transparent===!0&&z.side===Nn&&z.forceSinglePass===!1?(z.side=dn,z.needsUpdate=!0,R.renderBufferDirect(V,N,F,z,S,xe),z.side=Ui,z.needsUpdate=!0,R.renderBufferDirect(V,N,F,z,S,xe),z.side=Nn):R.renderBufferDirect(V,N,F,z,S,xe),S.onAfterRender(R,N,V,F,z,xe)}function Ec(S){let N=0;for(const V of S)V.texture!==null&&N++;return N}function Ts(S,N,V){N.isScene!==!0&&(N=at);const F=Oe.get(S),z=T.state.lights,xe=T.state.shadowsArray,Ce=z.state.version,pe=Q.getParameters(S,z.state,xe,N,V,T.state.lightProbeGridArray),we=Q.getProgramCacheKey(pe);let De=F.programs;F.environment=S.isMeshStandardMaterial||S.isMeshLambertMaterial||S.isMeshPhongMaterial?N.environment:null,F.fog=N.fog;const Ze=S.isMeshStandardMaterial||S.isMeshLambertMaterial&&!S.envMap||S.isMeshPhongMaterial&&!S.envMap;F.envMap=A.get(S.envMap||F.environment,Ze),F.envMapRotation=F.environment!==null&&S.envMap===null?N.environmentRotation:S.envMapRotation,De===void 0&&(S.addEventListener("dispose",St),De=new Map,F.programs=De,F.programVariants=new Map);let lt=De.get(we);if(lt!==void 0){if(F.currentProgram===lt&&F.lightsStateVersion===Ce)return Rc(S,pe),lt}else pe.uniforms=Q.getUniforms(S),U!==null&&S.isNodeMaterial&&U.build(S,V,pe),S.onBeforeCompile(pe,R),lt=Q.acquireProgram(pe,we),De.set(we,lt),F.uniforms=pe.uniforms;const Pe=F.uniforms;return(!S.isShaderMaterial&&!S.isRawShaderMaterial||S.clipping===!0)&&(Pe.clippingPlanes=K.uniform),Rc(S,pe),F.needsLights=Od(S),F.lightsStateVersion=Ce,F.needsLights&&(Pe.ambientLightColor.value=z.state.ambient,Pe.lightProbe.value=z.state.probe,Pe.sunLights.value=z.state.sun,Pe.sunLightShadows.value=z.state.sunShadow,Pe.directionalLights.value=z.state.directional,Pe.directionalLightShadows.value=z.state.directionalShadow,Pe.spotLights.value=z.state.spot,Pe.spotLightShadows.value=z.state.spotShadow,Pe.rectAreaLights.value=z.state.rectArea,Pe.ltc_1.value=z.state.rectAreaLTC1,Pe.ltc_2.value=z.state.rectAreaLTC2,Pe.pointLights.value=z.state.point,Pe.pointLightShadows.value=z.state.pointShadow,Pe.hemisphereLights.value=z.state.hemi,Pe.sunShadowMatrix.value=z.state.sunShadowMatrix,Pe.sunShadowCascade.value=z.state.sunShadowCascade,Pe.directionalShadowMatrix.value=z.state.directionalShadowMatrix,Pe.spotLightMatrix.value=z.state.spotLightMatrix,Pe.spotLightMap.value=z.state.spotLightMap,Pe.pointShadowMatrix.value=z.state.pointShadowMatrix),F.numLightProbeGrids=Ec(T.state.lightProbeGridArray),F.currentProgram=lt,F.uniformsList=null,lt}function kd(S,N,V,F,z){const xe=Oe.get(S),Ce=xe.currentProgram.id+","+F+","+z;let pe=xe.programVariants.get(Ce);return pe===void 0?(pe=Ts(S,N,V),xe.programVariants.set(Ce,pe)):(xe.currentProgram=pe,xe.uniformsList=null,xe.outputColorSpace=F,xe.toneMapping=z),pe}function Ac(S){if(S.uniformsList===null){const N=S.currentProgram.getUniforms();S.uniformsList=ra.seqWithValue(N.seq,S.uniforms)}return S.uniformsList}function Rc(S,N){const V=Oe.get(S);V.outputColorSpace=N.outputColorSpace,V.batching=N.batching,V.batchingColor=N.batchingColor,V.instancing=N.instancing,V.instancingColor=N.instancingColor,V.instancingMorph=N.instancingMorph,V.skinning=N.skinning,V.morphTargets=N.morphTargets,V.morphNormals=N.morphNormals,V.morphColors=N.morphColors,V.morphTargetsCount=N.morphTargetsCount,V.numClippingPlanes=N.numClippingPlanes,V.numIntersection=N.numClipIntersection,V.vertexAlphas=N.vertexAlphas,V.vertexTangents=N.vertexTangents,V.toneMapping=N.toneMapping}function Ud(S,N,V,F,z){N.isScene!==!0&&(N=at),We.resetTextureUnits();const xe=N.fog,Ce=F.isMeshStandardMaterial||F.isMeshLambertMaterial||F.isMeshPhongMaterial?N.environment:null,pe=ie===null?R.outputColorSpace:ie.isXRRenderTarget===!0?ie.texture.colorSpace:ht.workingColorSpace,we=F.isMeshStandardMaterial||F.isMeshLambertMaterial&&!F.envMap||F.isMeshPhongMaterial&&!F.envMap,De=A.get(F.envMap||Ce,we),Ze=F.vertexColors===!0&&!!V.attributes.color&&V.attributes.color.itemSize===4,lt=!!V.attributes.tangent&&(!!F.normalMap||F.anisotropy>0),Pe=!!V.morphAttributes.position,ct=!!V.morphAttributes.normal,Ut=!!V.morphAttributes.color;let Ct=Xn;F.toneMapped&&(ie===null||ie.isXRRenderTarget===!0)&&(Ct=R.toneMapping);const At=V.morphAttributes.position||V.morphAttributes.normal||V.morphAttributes.color,jt=At!==void 0?At.length:0,Le=Oe.get(F),cn=T.state.lights;if(le===!0&&(Te===!0||S!==j)){const Dt=S===j&&F.id===X;K.setState(F,S,Dt)}let Mt=!1,Ai=!1;F.version===Le.__version?Le.needsLights&&Le.lightsStateVersion!==cn.state.version||z.isBatchedMesh&&Le.batching===!1||!z.isBatchedMesh&&Le.batching===!0||z.isBatchedMesh&&Le.batchingColor===!0&&z._colorsTexture===null||z.isBatchedMesh&&Le.batchingColor===!1&&z._colorsTexture!==null||z.isInstancedMesh&&Le.instancing===!1||!z.isInstancedMesh&&Le.instancing===!0||z.isSkinnedMesh&&Le.skinning===!1||!z.isSkinnedMesh&&Le.skinning===!0||z.isInstancedMesh&&Le.instancingColor===!0&&z.instanceColor===null||z.isInstancedMesh&&Le.instancingColor===!1&&z.instanceColor!==null||z.isInstancedMesh&&Le.instancingMorph===!0&&z.morphTexture===null||z.isInstancedMesh&&Le.instancingMorph===!1&&z.morphTexture!==null||Le.envMap!==De||F.fog===!0&&Le.fog!==xe||Le.numClippingPlanes!==void 0&&(Le.numClippingPlanes!==K.numPlanes||Le.numIntersection!==K.numIntersection)||Le.vertexAlphas!==Ze||Le.vertexTangents!==lt||Le.morphTargets!==Pe||Le.morphNormals!==ct||Le.morphColors!==Ut||Le.morphTargetsCount!==jt||Le.numLightProbeGrids!==Ec(T.state.lightProbeGridArray)?Mt=!0:(Le.outputColorSpace!==pe||Le.toneMapping!==Ct)&&(Ai=!0):(Mt=!0,Le.__version=F.version);let en=Le.currentProgram;(Mt===!0||Ai===!0)&&(en=Ai===!0?kd(F,N,z,pe,Ct):Ts(F,N,z),U&&F.isNodeMaterial&&U.onUpdateProgram(F,en,Le));let vr=!1,ui=!1,Ri=!1;const pt=en.getUniforms(),Zt=Le.uniforms;if(me.useProgram(en.program)&&(vr=!0,ui=!0,Ri=!0),F.id!==X&&(X=F.id,ui=!0),vr||j!==S){me.buffers.depth.getReversed()&&S.reversedDepth!==!0&&(S._reversedDepth=!0,S.updateProjectionMatrix()),pt.setValue(k,"projectionMatrix",S.projectionMatrix),pt.setValue(k,"viewMatrix",S.matrixWorldInverse);const Xt=pt.map.cameraPosition;Xt!==void 0&&Xt.setValue(k,Je.setFromMatrixPosition(S.matrixWorld)),Et.logarithmicDepthBuffer&&pt.setValue(k,"logDepthBufFC",2/(Math.log(S.far+1)/Math.LN2)),(F.isMeshPhongMaterial||F.isMeshToonMaterial||F.isMeshLambertMaterial||F.isMeshBasicMaterial||F.isMeshStandardMaterial||F.isShaderMaterial)&&pt.setValue(k,"isOrthographic",S.isOrthographicCamera===!0),j!==S&&(j=S,ui=!0,Ri=!0)}if(Le.needsLights&&(cn.state.sunShadowMap.length>0&&pt.setValue(k,"sunShadowMap",cn.state.sunShadowMap,We),cn.state.directionalShadowMap.length>0&&pt.setValue(k,"directionalShadowMap",cn.state.directionalShadowMap,We),cn.state.spotShadowMap.length>0&&pt.setValue(k,"spotShadowMap",cn.state.spotShadowMap,We),cn.state.pointShadowMap.length>0&&pt.setValue(k,"pointShadowMap",cn.state.pointShadowMap,We)),z.isSkinnedMesh){pt.setOptional(k,z,"bindMatrix"),pt.setOptional(k,z,"bindMatrixInverse");const Dt=z.skeleton;Dt&&(Dt.boneTexture===null&&Dt.computeBoneTexture(),pt.setValue(k,"boneTexture",Dt.boneTexture,We))}z.isBatchedMesh&&(pt.setOptional(k,z,"batchingTexture"),pt.setValue(k,"batchingTexture",z._matricesTexture,We),pt.setOptional(k,z,"batchingIdTexture"),pt.setValue(k,"batchingIdTexture",z._indirectTexture,We),pt.setOptional(k,z,"batchingColorTexture"),z._colorsTexture!==null&&pt.setValue(k,"batchingColorTexture",z._colorsTexture,We));const Cn=V.morphAttributes;if((Cn.position!==void 0||Cn.normal!==void 0||Cn.color!==void 0)&&J.update(z,V,en),(ui||Le.receiveShadow!==z.receiveShadow)&&(Le.receiveShadow=z.receiveShadow,pt.setValue(k,"receiveShadow",z.receiveShadow)),(F.isMeshStandardMaterial||F.isMeshLambertMaterial||F.isMeshPhongMaterial)&&F.envMap===null&&N.environment!==null&&(Zt.envMapIntensity.value=N.environmentIntensity),Zt.dfgLUT!==void 0&&(Zt.dfgLUT.value=Xv()),ui){if(pt.setValue(k,"toneMappingExposure",R.toneMappingExposure),Le.needsLights&&Fd(Zt,Ri),xe&&F.fog===!0&&ce.refreshFogUniforms(Zt,xe),ce.refreshMaterialUniforms(Zt,F,Se,Ue,T.state.transmissionRenderTarget[S.id]),Le.needsLights&&Le.numLightProbeGrids>0){const Dt=y;let Xt=0;for(const Kn of T.state.lightProbeGridArray)Kn.texture!==null&&(Dt.textures[Xt]=Kn.texture,Dt.min[Xt]=Kn.boundingBox.min,Dt.max[Xt]=Kn.boundingBox.max,Dt.resolution[Xt]=Kn.resolution,Xt++);for(const Kn in Dt)Dt[Kn].length=Xt;Zt.probesSH.value=Dt.textures,Zt.probesMin.value=Dt.min,Zt.probesMax.value=Dt.max,Zt.probesResolution.value=Dt.resolution}ra.upload(k,Ac(Le),Zt,We)}if(F.isShaderMaterial&&F.uniformsNeedUpdate===!0&&(ra.upload(k,Ac(Le),Zt,We),F.uniformsNeedUpdate=!1),F.isSpriteMaterial&&pt.setValue(k,"center",z.center),pt.setValue(k,"modelViewMatrix",z.modelViewMatrix),pt.setValue(k,"normalMatrix",z.normalMatrix),pt.setValue(k,"modelMatrix",z.matrixWorld),F.uniformsGroups!==void 0){const Dt=F.uniformsGroups;for(let Xt=0,Kn=Dt.length;Xt<Kn;Xt++){const Pc=Dt[Xt];Ne.update(Pc,en),Ne.bind(Pc,en)}}return en}function Fd(S,N){S.ambientLightColor.needsUpdate=N,S.lightProbe.needsUpdate=N,S.sunLights.needsUpdate=N,S.sunLightShadows.needsUpdate=N,S.directionalLights.needsUpdate=N,S.directionalLightShadows.needsUpdate=N,S.pointLights.needsUpdate=N,S.pointLightShadows.needsUpdate=N,S.spotLights.needsUpdate=N,S.spotLightShadows.needsUpdate=N,S.rectAreaLights.needsUpdate=N,S.hemisphereLights.needsUpdate=N}function Od(S){return S.isMeshLambertMaterial||S.isMeshToonMaterial||S.isMeshPhongMaterial||S.isMeshStandardMaterial||S.isShadowMaterial||S.isShaderMaterial&&S.lights===!0}this.getActiveCubeFace=function(){return q},this.getActiveMipmapLevel=function(){return G},this.getRenderTarget=function(){return ie},this.setRenderTargetTextures=function(S,N,V){const F=Oe.get(S);F.__autoAllocateDepthBuffer=S.resolveDepthBuffer===!1,F.__autoAllocateDepthBuffer===!1&&(F.__useRenderToTexture=!1),Oe.get(S.texture).__webglTexture=N,Oe.get(S.depthTexture).__webglTexture=F.__autoAllocateDepthBuffer?void 0:V,F.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(S,N){const V=Oe.get(S);V.__webglFramebuffer=N,V.__useDefaultFramebuffer=N===void 0},this.setRenderTarget=function(S,N=0,V=0){ie=S,q=N,G=V;let F=null,z=!1,xe=!1;if(S){const pe=Oe.get(S);if(pe.__useDefaultFramebuffer!==void 0){me.bindFramebuffer(k.FRAMEBUFFER,pe.__webglFramebuffer),te.copy(S.viewport),Ee.copy(S.scissor),Be=S.scissorTest,me.viewport(te),me.scissor(Ee),me.setScissorTest(Be),X=-1;return}else if(pe.__webglFramebuffer===void 0)We.setupRenderTarget(S);else if(pe.__hasExternalTextures)We.rebindTextures(S,Oe.get(S.texture).__webglTexture,Oe.get(S.depthTexture).__webglTexture);else if(S.depthBuffer){const Ze=S.depthTexture;if(pe.__boundDepthTexture!==Ze){if(Ze!==null&&Oe.has(Ze)&&(S.width!==Ze.image.width||S.height!==Ze.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");We.setupDepthRenderbuffer(S)}}const we=S.texture;(we.isData3DTexture||we.isDataArrayTexture||we.isCompressedArrayTexture)&&(xe=!0);const De=Oe.get(S).__webglFramebuffer;S.isWebGLCubeRenderTarget?(Array.isArray(De[N])?F=De[N][V]:F=De[N],z=!0):S.samples>0&&We.useMultisampledRTT(S)===!1?F=Oe.get(S).__webglMultisampledFramebuffer:Array.isArray(De)?F=De[V]:F=De,te.copy(S.viewport),Ee.copy(S.scissor),Be=S.scissorTest}else te.copy(He).multiplyScalar(Se).floor(),Ee.copy(nt).multiplyScalar(Se).floor(),Be=rt;if(V!==0&&(F=H),me.bindFramebuffer(k.FRAMEBUFFER,F)&&me.drawBuffers(S,F),me.viewport(te),me.scissor(Ee),me.setScissorTest(Be),z){const pe=Oe.get(S.texture);k.framebufferTexture2D(k.FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_CUBE_MAP_POSITIVE_X+N,pe.__webglTexture,V)}else if(xe){const pe=N;for(let we=0;we<S.textures.length;we++){const De=Oe.get(S.textures[we]);k.framebufferTextureLayer(k.FRAMEBUFFER,k.COLOR_ATTACHMENT0+we,De.__webglTexture,V,pe)}}else if(S!==null&&V!==0){const pe=Oe.get(S.texture);k.framebufferTexture2D(k.FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_2D,pe.__webglTexture,V)}X=-1};function Cc(S){const N=Oe.get(S);return(N.__readFormat!==S.format||N.__readType!==S.type)&&(N.__readFormat=S.format,N.__readType=S.type,N.__formatReadable=Et.textureFormatReadable(S.format),N.__typeReadable=Et.textureTypeReadable(S.type)),N}this.readRenderTargetPixels=function(S,N,V,F,z,xe,Ce,pe=0){if(!(S&&S.isWebGLRenderTarget)){ft("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let we=Oe.get(S).__webglFramebuffer;if(S.isWebGLCubeRenderTarget&&Ce!==void 0&&(we=we[Ce],Array.isArray(we)&&(we=we[0])),we){me.bindFramebuffer(k.FRAMEBUFFER,we);try{const De=S.textures[pe],Ze=De.format,lt=De.type;S.textures.length>1&&k.readBuffer(k.COLOR_ATTACHMENT0+pe);const Pe=Cc(De);if(Pe.__formatReadable===!1){ft("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(Pe.__typeReadable===!1){ft("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}N>=0&&N<=S.width-F&&V>=0&&V<=S.height-z&&k.readPixels(N,V,F,z,ae.convert(Ze),ae.convert(lt),xe)}finally{const De=ie!==null?Oe.get(ie).__webglFramebuffer:null;me.bindFramebuffer(k.FRAMEBUFFER,De)}}},this.readRenderTargetPixelsAsync=async function(S,N,V,F,z,xe,Ce,pe=0){if(!(S&&S.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let we=Oe.get(S).__webglFramebuffer;if(S.isWebGLCubeRenderTarget&&Ce!==void 0&&(we=we[Ce],Array.isArray(we)&&(we=we[0])),we)if(N>=0&&N<=S.width-F&&V>=0&&V<=S.height-z){me.bindFramebuffer(k.FRAMEBUFFER,we);const De=S.textures[pe],Ze=De.format,lt=De.type;S.textures.length>1&&k.readBuffer(k.COLOR_ATTACHMENT0+pe);const Pe=Cc(De);if(Pe.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(Pe.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");const ct=k.createBuffer();k.bindBuffer(k.PIXEL_PACK_BUFFER,ct),k.bufferData(k.PIXEL_PACK_BUFFER,xe.byteLength,k.STREAM_READ),k.readPixels(N,V,F,z,ae.convert(Ze),ae.convert(lt),0),k.bindBuffer(k.PIXEL_PACK_BUFFER,null);const Ut=ie!==null?Oe.get(ie).__webglFramebuffer:null;me.bindFramebuffer(k.FRAMEBUFFER,Ut);const Ct=k.fenceSync(k.SYNC_GPU_COMMANDS_COMPLETE,0);return k.flush(),await Mf(k,Ct,4),k.bindBuffer(k.PIXEL_PACK_BUFFER,ct),k.getBufferSubData(k.PIXEL_PACK_BUFFER,0,xe),k.bindBuffer(k.PIXEL_PACK_BUFFER,null),k.deleteBuffer(ct),k.deleteSync(Ct),xe}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(S,N=null,V=0){const F=Math.pow(2,-V),z=Math.floor(S.image.width*F),xe=Math.floor(S.image.height*F),Ce=N!==null?N.x:0,pe=N!==null?N.y:0;We.setTexture2D(S,0),k.copyTexSubImage2D(k.TEXTURE_2D,V,0,0,Ce,pe,z,xe),me.unbindTexture()},this.copyTextureToTexture=function(S,N,V=null,F=null,z=0,xe=0){let Ce,pe,we,De,Ze,lt,Pe,ct,Ut;const Ct=S.isCompressedTexture?S.mipmaps[xe]:S.image;if(V!==null)Ce=V.max.x-V.min.x,pe=V.max.y-V.min.y,we=V.isBox3?V.max.z-V.min.z:1,De=V.min.x,Ze=V.min.y,lt=V.isBox3?V.min.z:0;else{const pt=Math.pow(2,-z);Ce=Math.floor(Ct.width*pt),pe=Math.floor(Ct.height*pt),S.isDataArrayTexture?we=Ct.depth:S.isData3DTexture?we=Math.floor(Ct.depth*pt):we=1,De=0,Ze=0,lt=0}F!==null?(Pe=F.x,ct=F.y,Ut=F.z):(Pe=0,ct=0,Ut=0);const At=ae.convert(N.format),jt=ae.convert(N.type);let Le;N.isData3DTexture?(We.setTexture3D(N,0),Le=k.TEXTURE_3D):N.isDataArrayTexture||N.isCompressedArrayTexture?(We.setTexture2DArray(N,0),Le=k.TEXTURE_2D_ARRAY):(We.setTexture2D(N,0),Le=k.TEXTURE_2D),me.activeTexture(k.TEXTURE0),me.pixelStorei(k.UNPACK_FLIP_Y_WEBGL,N.flipY),me.pixelStorei(k.UNPACK_PREMULTIPLY_ALPHA_WEBGL,N.premultiplyAlpha),me.pixelStorei(k.UNPACK_ALIGNMENT,N.unpackAlignment);const cn=me.getParameter(k.UNPACK_ROW_LENGTH),Mt=me.getParameter(k.UNPACK_IMAGE_HEIGHT),Ai=me.getParameter(k.UNPACK_SKIP_PIXELS),en=me.getParameter(k.UNPACK_SKIP_ROWS),vr=me.getParameter(k.UNPACK_SKIP_IMAGES);me.pixelStorei(k.UNPACK_ROW_LENGTH,Ct.width),me.pixelStorei(k.UNPACK_IMAGE_HEIGHT,Ct.height),me.pixelStorei(k.UNPACK_SKIP_PIXELS,De),me.pixelStorei(k.UNPACK_SKIP_ROWS,Ze),me.pixelStorei(k.UNPACK_SKIP_IMAGES,lt);const ui=S.isDataArrayTexture||S.isData3DTexture,Ri=N.isDataArrayTexture||N.isData3DTexture;if(S.isDepthTexture){const pt=Oe.get(S),Zt=Oe.get(N),Cn=Oe.get(pt.__renderTarget),Dt=Oe.get(Zt.__renderTarget);me.bindFramebuffer(k.READ_FRAMEBUFFER,Cn.__webglFramebuffer),me.bindFramebuffer(k.DRAW_FRAMEBUFFER,Dt.__webglFramebuffer);for(let Xt=0;Xt<we;Xt++)ui&&(k.framebufferTextureLayer(k.READ_FRAMEBUFFER,k.COLOR_ATTACHMENT0,Oe.get(S).__webglTexture,z,lt+Xt),k.framebufferTextureLayer(k.DRAW_FRAMEBUFFER,k.COLOR_ATTACHMENT0,Oe.get(N).__webglTexture,xe,Ut+Xt)),k.blitFramebuffer(De,Ze,De+Ce,Ze+pe,Pe,ct,Pe+Ce,ct+pe,k.DEPTH_BUFFER_BIT,k.NEAREST);me.bindFramebuffer(k.READ_FRAMEBUFFER,null),me.bindFramebuffer(k.DRAW_FRAMEBUFFER,null)}else if(z!==0||S.isRenderTargetTexture||Oe.has(S)){const pt=Oe.get(S),Zt=Oe.get(N);me.bindFramebuffer(k.READ_FRAMEBUFFER,L),me.bindFramebuffer(k.DRAW_FRAMEBUFFER,B);for(let Cn=0;Cn<we;Cn++)ui?k.framebufferTextureLayer(k.READ_FRAMEBUFFER,k.COLOR_ATTACHMENT0,pt.__webglTexture,z,lt+Cn):k.framebufferTexture2D(k.READ_FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_2D,pt.__webglTexture,z),Ri?k.framebufferTextureLayer(k.DRAW_FRAMEBUFFER,k.COLOR_ATTACHMENT0,Zt.__webglTexture,xe,Ut+Cn):k.framebufferTexture2D(k.DRAW_FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_2D,Zt.__webglTexture,xe),z!==0?k.blitFramebuffer(De,Ze,De+Ce,Ze+pe,Pe,ct,Pe+Ce,ct+pe,k.COLOR_BUFFER_BIT,k.NEAREST):Ri?k.copyTexSubImage3D(Le,xe,Pe,ct,Ut+Cn,De,Ze,Ce,pe):k.copyTexSubImage2D(Le,xe,Pe,ct,De,Ze,Ce,pe);me.bindFramebuffer(k.READ_FRAMEBUFFER,null),me.bindFramebuffer(k.DRAW_FRAMEBUFFER,null)}else Ri?S.isDataTexture||S.isData3DTexture?k.texSubImage3D(Le,xe,Pe,ct,Ut,Ce,pe,we,At,jt,Ct.data):N.isCompressedArrayTexture?k.compressedTexSubImage3D(Le,xe,Pe,ct,Ut,Ce,pe,we,At,Ct.data):k.texSubImage3D(Le,xe,Pe,ct,Ut,Ce,pe,we,At,jt,Ct):S.isDataTexture?k.texSubImage2D(k.TEXTURE_2D,xe,Pe,ct,Ce,pe,At,jt,Ct.data):S.isCompressedTexture?k.compressedTexSubImage2D(k.TEXTURE_2D,xe,Pe,ct,Ct.width,Ct.height,At,Ct.data):k.texSubImage2D(k.TEXTURE_2D,xe,Pe,ct,Ce,pe,At,jt,Ct);me.pixelStorei(k.UNPACK_ROW_LENGTH,cn),me.pixelStorei(k.UNPACK_IMAGE_HEIGHT,Mt),me.pixelStorei(k.UNPACK_SKIP_PIXELS,Ai),me.pixelStorei(k.UNPACK_SKIP_ROWS,en),me.pixelStorei(k.UNPACK_SKIP_IMAGES,vr),xe===0&&N.generateMipmaps===!0&&N.mipmapsAutoUpdate===!0&&k.generateMipmap(Le),me.unbindTexture()},this.initRenderTarget=function(S){Oe.get(S).__webglFramebuffer===void 0&&We.setupRenderTarget(S)},this.initTexture=function(S){S.isCubeTexture?We.setTextureCube(S,0):S.isData3DTexture?We.setTexture3D(S,0):S.isDataArrayTexture||S.isCompressedArrayTexture?We.setTexture2DArray(S,0):We.setTexture2D(S,0),me.unbindTexture()},this.resetState=function(){q=0,G=0,ie=null,me.reset(),he.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Un}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;const t=this.getContext();t.drawingBufferColorSpace=ht._getDrawingBufferColorSpace(e),t.unpackColorSpace=ht._getUnpackColorSpace()}}const aa={name:"CopyShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = opacity * texel;


		}`};class ws{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}}const Yv=new Ca(-1,1,1,-1,0,1);class $v extends zt{constructor(){super(),this.setAttribute("position",new vt([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new vt([0,2,0,0,2,0],2))}}const Zv=new $v;class ac{constructor(e){this._mesh=new ut(Zv,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,Yv)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}}class Kv extends ws{constructor(e,t="tDiffuse"){super(),this.textureID=t,this.uniforms=null,this.material=null,e instanceof an?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=bi.clone(e.uniforms),this.material=new an({name:e.name!==void 0?e.name:"unspecified",defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this._fsQuad=new ac(this.material)}render(e,t,n){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=n.texture),this._fsQuad.material=this.material,this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}}class Gh extends ws{constructor(e,t){super(),this.scene=e,this.camera=t,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,t,n){const i=e.getContext(),r=e.state;r.buffers.color.setMask(!1),r.buffers.depth.setMask(!1),r.buffers.color.setLocked(!0),r.buffers.depth.setLocked(!0);let a,o;this.inverse?(a=0,o=1):(a=1,o=0),r.buffers.stencil.setTest(!0),r.buffers.stencil.setOp(i.REPLACE,i.REPLACE,i.REPLACE),r.buffers.stencil.setFunc(i.ALWAYS,a,4294967295),r.buffers.stencil.setClear(o),r.buffers.stencil.setLocked(!0),e.setRenderTarget(n),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(t),this.clear&&e.clear(),e.render(this.scene,this.camera),r.buffers.color.setLocked(!1),r.buffers.depth.setLocked(!1),r.buffers.color.setMask(!0),r.buffers.depth.setMask(!0),r.buffers.stencil.setLocked(!1),r.buffers.stencil.setFunc(i.EQUAL,1,4294967295),r.buffers.stencil.setOp(i.KEEP,i.KEEP,i.KEEP),r.buffers.stencil.setLocked(!0)}}class Jv extends ws{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}}class Qv{constructor(e,t){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),t===void 0){const n=e.getSize(new ne);this._width=n.width,this._height=n.height,t=new $t(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:on}),t.texture.name="EffectComposer.rt1"}else this._width=t.width,this._height=t.height;this.renderTarget1=t,this.renderTarget2=t.clone(),this.renderTarget2.texture.name="EffectComposer.rt2",this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new Kv(aa),this.copyPass.material.blending=Ni,this.timer=new Kp}swapBuffers(){const e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,t){this.passes.splice(t,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){const t=this.passes.indexOf(e);t!==-1&&this.passes.splice(t,1)}isLastEnabledPass(e){for(let t=e+1;t<this.passes.length;t++)if(this.passes[t].enabled)return!1;return!0}render(e){this.timer.update(),e===void 0&&(e=this.timer.getDelta());const t=this.renderer.getRenderTarget();let n=!1;for(let i=0,r=this.passes.length;i<r;i++){const a=this.passes[i];if(a.enabled!==!1){if(a.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(i),a.render(this.renderer,this.writeBuffer,this.readBuffer,e,n),a.needsSwap){if(n){const o=this.renderer.getContext(),l=this.renderer.state.buffers.stencil;l.setFunc(o.NOTEQUAL,1,4294967295),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),l.setFunc(o.EQUAL,1,4294967295)}this.swapBuffers()}Gh!==void 0&&(a instanceof Gh?n=!0:a instanceof Jv&&(n=!1))}}this.renderer.setRenderTarget(t)}reset(e){if(e===void 0){const t=this.renderer.getSize(new ne);this._pixelRatio=this.renderer.getPixelRatio(),this._width=t.width,this._height=t.height,e=this.renderTarget1.clone(),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,t){this._width=e,this._height=t;const n=this._width*this._pixelRatio,i=this._height*this._pixelRatio;this.renderTarget1.setSize(n,i),this.renderTarget2.setSize(n,i);for(let r=0;r<this.passes.length;r++)this.passes[r].setSize(n,i)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}}class jv extends ws{constructor(e,t,n=null,i=null,r=null){super(),this.scene=e,this.camera=t,this.overrideMaterial=n,this.clearColor=i,this.clearAlpha=r,this.clear=!0,this.clearDepth=!1,this.needsSwap=!1,this.isRenderPass=!0,this._oldClearColor=new Re}render(e,t,n){const i=e.autoClear;e.autoClear=!1;let r,a;this.overrideMaterial!==null&&(a=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor!==null&&(e.getClearColor(this._oldClearColor),e.setClearColor(this.clearColor,e.getClearAlpha())),this.clearAlpha!==null&&(r=e.getClearAlpha(),e.setClearAlpha(this.clearAlpha)),this.clearDepth==!0&&e.clearDepth(),e.setRenderTarget(this.renderToScreen?null:n),this.clear===!0&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),e.render(this.scene,this.camera),this.clearColor!==null&&e.setClearColor(this._oldClearColor),this.clearAlpha!==null&&e.setClearAlpha(r),this.overrideMaterial!==null&&(this.scene.overrideMaterial=a),e.autoClear=i}}const e_={uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new Re(0)},defaultOpacity:{value:0}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform vec3 defaultColor;
		uniform float defaultOpacity;
		uniform float luminosityThreshold;
		uniform float smoothWidth;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );

			float v = luminance( texel.xyz );

			vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

			float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

			gl_FragColor = mix( outputColor, texel, alpha );

		}`};class _s extends ws{constructor(e,t=1,n,i){super(),this.strength=t,this.radius=n,this.threshold=i,this.resolution=e!==void 0?new ne(e.x,e.y):new ne(256,256),this.clearColor=new Re(0,0,0),this.needsSwap=!1,this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let r=Math.round(this.resolution.x/2),a=Math.round(this.resolution.y/2);this.renderTargetBright=new $t(r,a,{type:on,depthBuffer:!1}),this.renderTargetBright.texture.name="UnrealBloomPass.bright",this.renderTargetBright.texture.generateMipmaps=!1;for(let h=0;h<this.nMips;h++){const d=new $t(r,a,{type:on,depthBuffer:!1});d.texture.name="UnrealBloomPass.h"+h,d.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(d);const f=new $t(r,a,{type:on,depthBuffer:!1});f.texture.name="UnrealBloomPass.v"+h,f.texture.generateMipmaps=!1,this.renderTargetsVertical.push(f),r=Math.round(r/2),a=Math.round(a/2)}const o=e_;this.highPassUniforms=bi.clone(o.uniforms),this.highPassUniforms.luminosityThreshold.value=i,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new an({uniforms:this.highPassUniforms,vertexShader:o.vertexShader,fragmentShader:o.fragmentShader}),this.separableBlurMaterials=[];const l=[6,10,14,18,22];r=Math.round(this.resolution.x/2),a=Math.round(this.resolution.y/2);for(let h=0;h<this.nMips;h++)this.separableBlurMaterials.push(this._getSeparableBlurMaterial(l[h])),this.separableBlurMaterials[h].uniforms.invSize.value=new ne(1/r,1/a),r=Math.round(r/2),a=Math.round(a/2);this.compositeMaterial=this._getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=t,this.compositeMaterial.uniforms.bloomRadius.value=.1;const c=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=c,this.bloomTintColors=[new C(1,1,1),new C(1,1,1),new C(1,1,1),new C(1,1,1),new C(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,this.copyUniforms=bi.clone(aa.uniforms),this.blendMaterial=new an({uniforms:this.copyUniforms,vertexShader:aa.vertexShader,fragmentShader:aa.fragmentShader,premultipliedAlpha:!0,blending:Ao,depthTest:!1,depthWrite:!1,transparent:!0}),this._oldClearColor=new Re,this._oldClearAlpha=1,this._basic=new Aa,this._fsQuad=new ac(null)}dispose(){for(let e=0;e<this.renderTargetsHorizontal.length;e++)this.renderTargetsHorizontal[e].dispose();for(let e=0;e<this.renderTargetsVertical.length;e++)this.renderTargetsVertical[e].dispose();this.renderTargetBright.dispose();for(let e=0;e<this.separableBlurMaterials.length;e++)this.separableBlurMaterials[e].dispose();this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this._basic.dispose(),this._fsQuad.dispose()}setSize(e,t){let n=Math.round(e/2),i=Math.round(t/2);this.renderTargetBright.setSize(n,i);for(let r=0;r<this.nMips;r++)this.renderTargetsHorizontal[r].setSize(n,i),this.renderTargetsVertical[r].setSize(n,i),this.separableBlurMaterials[r].uniforms.invSize.value=new ne(1/n,1/i),n=Math.round(n/2),i=Math.round(i/2)}render(e,t,n,i,r){e.getClearColor(this._oldClearColor),this._oldClearAlpha=e.getClearAlpha();const a=e.autoClear;e.autoClear=!1,e.setClearColor(this.clearColor,0),r&&e.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this._fsQuad.material=this._basic,this._basic.map=n.texture,e.setRenderTarget(null),e.clear(),this._fsQuad.render(e)),this.highPassUniforms.tDiffuse.value=n.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this._fsQuad.material=this.materialHighPassFilter,e.setRenderTarget(this.renderTargetBright),e.clear(),this._fsQuad.render(e);let o=this.renderTargetBright;for(let l=0;l<this.nMips;l++)this._fsQuad.material=this.separableBlurMaterials[l],this.separableBlurMaterials[l].uniforms.colorTexture.value=o.texture,this.separableBlurMaterials[l].uniforms.direction.value=_s.BlurDirectionX,e.setRenderTarget(this.renderTargetsHorizontal[l]),e.clear(),this._fsQuad.render(e),this.separableBlurMaterials[l].uniforms.colorTexture.value=this.renderTargetsHorizontal[l].texture,this.separableBlurMaterials[l].uniforms.direction.value=_s.BlurDirectionY,e.setRenderTarget(this.renderTargetsVertical[l]),e.clear(),this._fsQuad.render(e),o=this.renderTargetsVertical[l];this._fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,e.setRenderTarget(this.renderTargetsHorizontal[0]),e.clear(),this._fsQuad.render(e),this._fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,r&&e.state.buffers.stencil.setTest(!0),this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(n),this._fsQuad.render(e)),e.setClearColor(this._oldClearColor,this._oldClearAlpha),e.autoClear=a}_getSeparableBlurMaterial(e){const t=[],n=e/3;for(let a=0;a<e;a++)t.push(.39894*Math.exp(-.5*a*a/(n*n))/n);const i=[],r=[];for(let a=1;a<e;a+=2){const o=t[a],l=a+1<e?t[a+1]:0,c=o+l;i.push((a*o+(a+1)*l)/c),r.push(c)}return new an({defines:{KERNEL_PAIRS:i.length},uniforms:{colorTexture:{value:null},invSize:{value:new ne(.5,.5)},direction:{value:new ne(.5,.5)},centerWeight:{value:t[0]},gaussianOffsets:{value:i},gaussianWeights:{value:r}},vertexShader:`

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}`,fragmentShader:`

				#include <common>

				varying vec2 vUv;

				uniform sampler2D colorTexture;
				uniform vec2 invSize;
				uniform vec2 direction;
				uniform float centerWeight;
				uniform float gaussianOffsets[KERNEL_PAIRS];
				uniform float gaussianWeights[KERNEL_PAIRS];

				void main() {

					vec3 diffuseSum = texture2D( colorTexture, vUv ).rgb * centerWeight;

					for ( int i = 0; i < KERNEL_PAIRS; i ++ ) {

						vec2 uvOffset = direction * invSize * gaussianOffsets[ i ];
						vec3 sample1 = texture2D( colorTexture, vUv + uvOffset ).rgb;
						vec3 sample2 = texture2D( colorTexture, vUv - uvOffset ).rgb;
						diffuseSum += ( sample1 + sample2 ) * gaussianWeights[ i ];

					}

					gl_FragColor = vec4( diffuseSum, 1.0 );

				}`})}_getCompositeMaterial(e){return new an({defines:{NUM_MIPS:e},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}`,fragmentShader:`

				varying vec2 vUv;

				uniform sampler2D blurTexture1;
				uniform sampler2D blurTexture2;
				uniform sampler2D blurTexture3;
				uniform sampler2D blurTexture4;
				uniform sampler2D blurTexture5;
				uniform float bloomStrength;
				uniform float bloomRadius;
				uniform float bloomFactors[NUM_MIPS];
				uniform vec3 bloomTintColors[NUM_MIPS];

				float lerpBloomFactor( const in float factor ) {

					float mirrorFactor = 1.2 - factor;
					return mix( factor, mirrorFactor, bloomRadius );

				}

				void main() {

					// 3.0 for backwards compatibility with previous alpha-based intensity
					vec3 bloom = 3.0 * bloomStrength * (
						lerpBloomFactor( bloomFactors[ 0 ] ) * bloomTintColors[ 0 ] * texture2D( blurTexture1, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 1 ] ) * bloomTintColors[ 1 ] * texture2D( blurTexture2, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 2 ] ) * bloomTintColors[ 2 ] * texture2D( blurTexture3, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 3 ] ) * bloomTintColors[ 3 ] * texture2D( blurTexture4, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 4 ] ) * bloomTintColors[ 4 ] * texture2D( blurTexture5, vUv ).rgb
					);

					float bloomAlpha = max( bloom.r, max( bloom.g, bloom.b ) );
					gl_FragColor = vec4( bloom, bloomAlpha );

				}`})}}_s.BlurDirectionX=new ne(1,0);_s.BlurDirectionY=new ne(0,1);const Zr={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
		precision highp float;

		uniform mat4 modelViewMatrix;
		uniform mat4 projectionMatrix;

		attribute vec3 position;
		attribute vec2 uv;

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		precision highp float;

		uniform sampler2D tDiffuse;

		#include <tonemapping_pars_fragment>
		#include <colorspace_pars_fragment>

		varying vec2 vUv;

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );

			// tone mapping

			#ifdef LINEAR_TONE_MAPPING

				gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );

			#elif defined( REINHARD_TONE_MAPPING )

				gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );

			#elif defined( CINEON_TONE_MAPPING )

				gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );

			#elif defined( ACES_FILMIC_TONE_MAPPING )

				gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );

			#elif defined( AGX_TONE_MAPPING )

				gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );

			#elif defined( NEUTRAL_TONE_MAPPING )

				gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );

			#elif defined( CUSTOM_TONE_MAPPING )

				gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );

			#endif

			// color space

			#ifdef SRGB_TRANSFER

				gl_FragColor = sRGBTransferOETF( gl_FragColor );

			#endif

		}`};class t_ extends ws{constructor(){super(),this.isOutputPass=!0,this.uniforms=bi.clone(Zr.uniforms),this.material=new $u({name:Zr.name,uniforms:this.uniforms,vertexShader:Zr.vertexShader,fragmentShader:Zr.fragmentShader}),this._fsQuad=new ac(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,t,n){this.uniforms.tDiffuse.value=n.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},ht.getTransfer(this._outputColorSpace)===yt&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===Il?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===Nl?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===kl?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===Ta?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===Fl?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===Ol?this.material.defines.NEUTRAL_TONE_MAPPING="":this._toneMapping===Ul&&(this.material.defines.CUSTOM_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}}class Da extends ut{constructor(){const e=Da.SkyShader,t=new an({name:e.name,uniforms:bi.clone(e.uniforms),vertexShader:e.vertexShader,fragmentShader:e.fragmentShader,side:dn,depthWrite:!1});super(new oe(1,1,1),t),this.isSky=!0}}Da.SkyShader={name:"SkyShader",uniforms:{turbidity:{value:2},rayleigh:{value:1},mieCoefficient:{value:.005},mieDirectionalG:{value:.8},sunPosition:{value:new C},cloudScale:{value:2e-4},cloudSpeed:{value:2e-5},cloudCoverage:{value:.4},cloudDensity:{value:.4},cloudElevation:{value:.5},showSunDisc:{value:1},time:{value:0}},vertexShader:`
		uniform vec3 sunPosition;
		uniform float rayleigh;
		uniform float turbidity;
		uniform float mieCoefficient;

		varying vec3 vWorldPosition;
		varying vec3 vSunDirection;
		varying float vSunfade;
		varying vec3 vBetaR;
		varying vec3 vBetaM;
		varying float vSunE;

		// constants for atmospheric scattering
		const float e = 2.71828182845904523536028747135266249775724709369995957;
		const float pi = 3.141592653589793238462643383279502884197169;

		// wavelength of used primaries, according to preetham
		const vec3 lambda = vec3( 680E-9, 550E-9, 450E-9 );
		// this pre-calculation replaces older TotalRayleigh(vec3 lambda) function:
		// (8.0 * pow(pi, 3.0) * pow(pow(n, 2.0) - 1.0, 2.0) * (6.0 + 3.0 * pn)) / (3.0 * N * pow(lambda, vec3(4.0)) * (6.0 - 7.0 * pn))
		const vec3 totalRayleigh = vec3( 5.804542996261093E-6, 1.3562911419845635E-5, 3.0265902468824876E-5 );

		// mie stuff
		// K coefficient for the primaries
		const float v = 4.0;
		const vec3 K = vec3( 0.686, 0.678, 0.666 );
		// MieConst = pi * pow( ( 2.0 * pi ) / lambda, vec3( v - 2.0 ) ) * K
		const vec3 MieConst = vec3( 1.8399918514433978E14, 2.7798023919660528E14, 4.0790479543861094E14 );

		// earth shadow hack
		// cutoffAngle = pi / 1.95;
		const float cutoffAngle = 1.6110731556870734;
		const float steepness = 1.5;
		const float EE = 1000.0;

		float sunIntensity( float zenithAngleCos ) {
			zenithAngleCos = clamp( zenithAngleCos, -1.0, 1.0 );
			return EE * max( 0.0, 1.0 - pow( e, -( ( cutoffAngle - acos( zenithAngleCos ) ) / steepness ) ) );
		}

		vec3 totalMie( float T ) {
			float c = ( 0.2 * T ) * 10E-18;
			return 0.434 * c * MieConst;
		}

		void main() {

			vec4 worldPosition = modelMatrix * vec4( position, 1.0 );
			vWorldPosition = worldPosition.xyz;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			gl_Position.z = gl_Position.w; // set z to camera.far

			vSunDirection = normalize( sunPosition );

			vSunE = sunIntensity( vSunDirection.y );

			vSunfade = 1.0 - clamp( 1.0 - exp( ( sunPosition.y / 450000.0 ) ), 0.0, 1.0 );

			float rayleighCoefficient = rayleigh - ( 1.0 * ( 1.0 - vSunfade ) );

			// extinction (absorption + out scattering)
			// rayleigh coefficients
			vBetaR = totalRayleigh * rayleighCoefficient;

			// mie coefficients
			vBetaM = totalMie( turbidity ) * mieCoefficient;

		}`,fragmentShader:`
		varying vec3 vWorldPosition;
		varying vec3 vSunDirection;
		varying vec3 vBetaR;
		varying vec3 vBetaM;
		varying float vSunE;

		uniform float mieDirectionalG;
		uniform float cloudScale;
		uniform float cloudSpeed;
		uniform float cloudCoverage;
		uniform float cloudDensity;
		uniform float cloudElevation;
		uniform float showSunDisc;
		uniform float time;

		// gradient at a lattice corner; sinless hash so every GPU produces the same clouds
		vec2 gradient( vec2 i ) {
			vec3 p = fract( i.xyx * vec3( 0.1031, 0.1030, 0.0973 ) );
			p += dot( p, p.yzx + 33.33 );
			return fract( ( p.xx + p.yz ) * p.zy ) * 2.0 - 1.0;
		}

		// 2D gradient noise: isotropic lobes like Perlin at value-noise cost
		float noise( vec2 p ) {
			vec2 i = floor( p );
			vec2 f = fract( p );
			vec2 u = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 ); // quintic fade
			float a = dot( gradient( i ), f );
			float b = dot( gradient( i + vec2( 1.0, 0.0 ) ), f - vec2( 1.0, 0.0 ) );
			float c = dot( gradient( i + vec2( 0.0, 1.0 ) ), f - vec2( 0.0, 1.0 ) );
			float d = dot( gradient( i + vec2( 1.0, 1.0 ) ), f - vec2( 1.0, 1.0 ) );
			return mix( mix( a, b, u.x ), mix( c, d, u.x ), u.y ) * 1.6; // ~[-1,1]
		}

		// fbm; per-octave drift makes clouds billow instead of scrolling as a rigid stamp
		float fbm( vec2 p, float drift ) {
			float result = 0.0;
			float amplitude = 1.0;
			for ( int i = 0; i < 4; i ++ ) {
				result += amplitude * noise( p );
				amplitude *= 0.5;
				p = p * 2.0 + drift;
			}
			return result;
		}

		// constants for atmospheric scattering
		const float pi = 3.141592653589793238462643383279502884197169;

		const float n = 1.0003; // refractive index of air
		const float N = 2.545E25; // number of molecules per unit volume for air at 288.15K and 1013mb (sea level -45 celsius)

		// optical length at zenith for molecules
		const float rayleighZenithLength = 8.4E3;
		const float mieZenithLength = 1.25E3;
		// 66 arc seconds -> degrees, and the cosine of that
		const float sunAngularDiameterCos = 0.999956676946448443553574619906976478926848692873900859324;

		// 3.0 / ( 16.0 * pi )
		const float THREE_OVER_SIXTEENPI = 0.05968310365946075;
		// 1.0 / ( 4.0 * pi )
		const float ONE_OVER_FOURPI = 0.07957747154594767;

		float rayleighPhase( float cosTheta ) {
			return THREE_OVER_SIXTEENPI * ( 1.0 + pow( cosTheta, 2.0 ) );
		}

		float hgPhase( float cosTheta, float g ) {
			float g2 = pow( g, 2.0 );
			float inverse = 1.0 / pow( 1.0 - 2.0 * g * cosTheta + g2, 1.5 );
			return ONE_OVER_FOURPI * ( ( 1.0 - g2 ) * inverse );
		}

		void main() {

			vec3 direction = normalize( vWorldPosition - cameraPosition );

			// optical length
			// cutoff angle at 90 to avoid singularity in next formula.
			float zenithAngle = acos( max( 0.0, direction.y ) );
			float inverse = 1.0 / ( cos( zenithAngle ) + 0.15 * pow( 93.885 - ( ( zenithAngle * 180.0 ) / pi ), -1.253 ) );
			float sR = rayleighZenithLength * inverse;
			float sM = mieZenithLength * inverse;

			// combined extinction factor
			vec3 Fex = exp( -( vBetaR * sR + vBetaM * sM ) );

			// in scattering
			float cosTheta = dot( direction, vSunDirection );

			float rPhase = rayleighPhase( cosTheta * 0.5 + 0.5 );
			vec3 betaRTheta = vBetaR * rPhase;

			float mPhase = hgPhase( cosTheta, mieDirectionalG );
			vec3 betaMTheta = vBetaM * mPhase;

			vec3 Lin = pow( vSunE * ( ( betaRTheta + betaMTheta ) / ( vBetaR + vBetaM ) ) * ( 1.0 - Fex ), vec3( 1.5 ) );
			Lin *= mix( vec3( 1.0 ), pow( vSunE * ( ( betaRTheta + betaMTheta ) / ( vBetaR + vBetaM ) ) * Fex, vec3( 1.0 / 2.0 ) ), clamp( pow( 1.0 - vSunDirection.y, 5.0 ), 0.0, 1.0 ) );

			// nightsky
			float theta = acos( direction.y ); // elevation --> y-axis, [-pi/2, pi/2]
			float phi = atan( direction.z, direction.x ); // azimuth --> x-axis [-pi/2, pi/2]
			vec2 uv = vec2( phi, theta ) / vec2( 2.0 * pi, pi ) + vec2( 0.5, 0.0 );
			vec3 L0 = vec3( 0.1 ) * Fex;

			// composition + solar disc
			float sundisc = clamp( ( cosTheta - sunAngularDiameterCos ) * 50000.0, 0.0, 1.0 ) * showSunDisc;
			vec3 sundiscColor = ( 760.0 * sundisc ) * min( vSunE * Fex, 80.0 );

			vec3 texColor = ( Lin + L0 ) * 0.04 + sundiscColor + vec3( 0.0, 0.0003, 0.00075 );

			// Clouds
			if ( direction.y > 0.0 && cloudCoverage > 0.0 ) {

				// Project to cloud plane (higher elevation = clouds appear lower/closer)
				float elevation = mix( 1.0, 0.1, cloudElevation );
				vec2 cloudUV = direction.xz / ( direction.y * elevation );
				cloudUV *= cloudScale;
				cloudUV += time * cloudSpeed;

				// Cloud density field
				float evolve = time * cloudSpeed * 300.0;
				float cloudNoise = clamp( fbm( cloudUV * 1000.0, evolve ) * 0.7 + 0.5, 0.0, 1.0 );

				// Large-scale coverage variation: clear gaps next to dense banks
				float region = noise( cloudUV * 300.0 ) * 0.37 + 0.5;
				float cov = clamp( cloudCoverage + ( region - 0.5 ) * 0.6, 0.0, 1.0 );

				// Carve clouds where noise rises above the coverage level
				float threshold = 1.0 - cov;
				float cloudMask = smoothstep( threshold, threshold + 0.3, cloudNoise );

				// Fade clouds near horizon (adjusted by elevation)
				float horizonFade = smoothstep( 0.0, 0.03 + 0.06 * cloudElevation, direction.y );
				cloudMask *= horizonFade;

				// Cloud lighting from the sky's own radiance
				float dayFactor = smoothstep( -0.08, 0.3, vSunDirection.y );
				vec3 sunColor = vSunE * Fex * 0.22 * 0.04; // 0.22 ~ albedo/pi, 0.04 = exposure; the aerial composite adds the eye-leg extinction
				vec3 skyAmbient = Lin * 0.04 + vec3( 0.0, 0.0003, 0.00075 );

				// Beer-powder self-shadow from the sampled density
				float depth = max( 0.0, cloudNoise - threshold );
				float beer = exp( depth * -4.0 );
				float powder = 1.0 - beer * beer; // beer*beer == exp(-8*depth)
				float shade = mix( 0.45, 1.0, clamp( beer * powder * 2.6, 0.0, 1.0 ) ); // 2.6 = 1/0.385, normalizes beer*powder peak to 1

				// Henyey-Greenstein forward lobe ( g = 0.7 ): silver lining on rims toward the sun
				float silver = clamp( 0.51 / pow( 1.49 - cosTheta * 1.4, 1.5 ), 0.0, 3.0 ); // 0.51=1-g^2, 1.49=1+g^2, 1.4=2g
				float edge = cloudMask * ( 1.0 - cloudMask ) * 4.0;

				vec3 cloudColor = skyAmbient + sunColor * shade;
				cloudColor += sunColor * silver * edge * 0.6;
				cloudColor *= max( dayFactor, 0.03 );

				// Cloud opacity via Beer's law: density sets how solid the clouds get
				float alpha = ( 1.0 - exp( depth * cloudDensity * -12.0 ) ) * horizonFade;

				// Occlude the sun disc/glow behind opaque cloud
				texColor -= L0 * 0.04 * alpha;

				// Composite through the atmosphere so distant clouds dissolve into haze
				vec3 cloudAerial = mix( texColor, cloudColor, Fex );
				texColor = mix( texColor, cloudAerial, alpha );

			}

			gl_FragColor = vec4( texColor, 1.0 );

			#include <tonemapping_fragment>
			#include <colorspace_fragment>

		}`};function Vh(){const s=new Da;s.scale.setScalar(2e4);const e=s.material.uniforms;return e.turbidity.value=4.5,e.rayleigh.value=1.4,e.mieCoefficient.value=.004,e.mieDirectionalG.value=.86,s}function Wh(s,e){const t=Mi.degToRad(90-s),n=Mi.degToRad(e);return new C().setFromSphericalCoords(1,t,n)}class n_{constructor(e,{shot:t=!1,quality:n="high"}={}){const i=new qv({canvas:e,antialias:!1,powerPreference:"high-performance",preserveDrawingBuffer:t});this.renderer=i,this.quality=n,i.setPixelRatio(Math.min(window.devicePixelRatio,n==="high"?2:1.5)),i.setSize(innerWidth,innerHeight),i.toneMapping=Ta,i.toneMappingExposure=.55,i.shadowMap.enabled=!0,i.shadowMap.type=qs,this.scene=new fl,this.camera=new pn(45,innerWidth/innerHeight,.5,12e3),this.camera.layers.enable(1),this.sunDir=new C,this.sky=Vh(),this.scene.add(this.sky),this.fog=new Jl(11125458,35e-5),this.scene.fog=this.fog,this.sun=new Qu(16773336,3.2),this.sun.castShadow=!0,this.sun.shadow.mapSize.set(2048,2048);const r=this.sun.shadow.camera;r.left=-70,r.right=70,r.top=70,r.bottom=-70,r.near=10,r.far=1600,this.sun.shadow.bias=-3e-4,this.sun.shadow.normalBias=.35,this.scene.add(this.sun,this.sun.target),this.hemi=new Zu(12572908,4937268,.7),this.scene.add(this.hemi),this.stars=i_(),this.scene.add(this.stars),this.nightSky=new Re(858160),this.pmrem=new cr(i),this.envScene=new fl,this.envSky=Vh(),this.envScene.add(this.envSky);const a=new $t(1,1,{type:on,samples:4});this.composer=new Qv(i,a),this.composer.setPixelRatio(i.getPixelRatio()),this.composer.setSize(innerWidth,innerHeight),this.composer.addPass(new jv(this.scene,this.camera)),this.bloom=new _s(new ne(innerWidth/2,innerHeight/2),.14,.4,1.6),this.composer.addPass(this.bloom),this.composer.addPass(new t_),addEventListener("resize",()=>this.resize()),this.setTime(10.5)}resize(){this.camera.aspect=innerWidth/innerHeight,this.camera.updateProjectionMatrix(),this.renderer.setSize(innerWidth,innerHeight),this.composer.setSize(innerWidth,innerHeight)}setTime(e,t=0){this.hour=e;const n=(e-5.5)/14,i=Math.sin(Math.PI*n)*54-3,r=105+n*150,a=Mi.smoothstep(i,-5,8),o=1-a,l=1-Mi.smoothstep(i,3,26);this.sunDir.copy(Wh(Math.max(i,-10),r));const c=this.sky.material.uniforms;c.sunPosition.value.copy(this.sunDir),c.turbidity.value=4.5+t*8,c.rayleigh.value=1.4+t*1.5,this.lightDir=o>.5?Wh(38,r+180):this.sunDir;const h=Mi.smoothstep(o,.5,.9),d=3.2*a*(1-t*.75);this.sun.intensity=o>.5?.9*h*(1-t*.6):d,o>.5?this.sun.color.setRGB(.62,.74,1):this.sun.color.setRGB(1,.94-l*.28,.85-l*.5),this.hemi.intensity=.34+.2*a,this.hemi.color.setRGB(as(.36,.75,a),as(.46,.85,a),as(.72,.93,a)),this.hemi.groundColor.setRGB(as(.1,.3,a),as(.12,.34,a),as(.16,.2,a));const f=new Re(11125458).lerp(new Re(14723192),l*.7).lerp(new Re(10134440),t);this.fog.color.copy(f).lerp(new Re(1714758),o),this.fog.density=35e-5+t*.0012+o*15e-5,this.renderer.toneMappingExposure=.5+o*.35,this.sky.visible=o<.97,this.scene.background=this.nightSky,this.stars.material.opacity=Mi.smoothstep(o,.55,1)*(1-t),this.stars.visible=this.stars.material.opacity>.01,this.nightAmt=o,this.envDirty=!0}refreshEnv(){if(!this.envDirty)return;this.envDirty=!1;const e=this.envSky.material.uniforms,t=this.sky.material.uniforms;for(const n of["sunPosition","turbidity","rayleigh"])e[n].value=t[n].value.clone?t[n].value.clone():t[n].value;this.envRT?.dispose(),this.envRT=this.pmrem.fromScene(this.envScene,0,1,2e4),this.scene.environment=this.envRT.texture,this.scene.environmentIntensity=.15+.25*(1-this.nightAmt)}followShadow(e){const t=.13671875,n=Math.round(e.x/t)*t,i=Math.round(e.z/t)*t;this.sun.target.position.set(n,e.y,i),this.sun.position.set(n,e.y,i).addScaledVector(this.lightDir||this.sunDir,800),this.stars.position.copy(this.camera.position)}render(){this.refreshEnv(),this.composer.render()}}function as(s,e,t){return s+(e-s)*t}function i_(){const e=new Float32Array(5400),t=new Float32Array(1800*3);let n=7;const i=()=>(n=n*16807%2147483647)/2147483647;for(let l=0;l<1800;l++){const c=.05+i()*.95,h=i()*Math.PI*2,d=Math.sqrt(1-c*c);e.set([Math.cos(h)*d*9e3,c*9e3,Math.sin(h)*d*9e3],l*3);const f=.5+i()*.5,u=i();t.set([f*(u<.2?1:.85),f*.9,f*(u>.8?.8:1)],l*3)}const r=new zt;r.setAttribute("position",new gn(e,3)),r.setAttribute("color",new gn(t,3));const a=new Nu({size:1.6,sizeAttenuation:!1,vertexColors:!0,transparent:!0,depthWrite:!1,fog:!1}),o=new op(r,a);return o.frustumCulled=!1,o.renderOrder=-1,o}const qn=[{id:"bronze",name:"Bronze",color:12089658,lvl:1},{id:"iron",name:"Iron",color:9080208,lvl:10},{id:"steel",name:"Steel",color:12568268,lvl:20},{id:"duskite",name:"Duskite",color:4874160,lvl:40},{id:"emberite",name:"Emberite",color:13124906,lvl:60},{id:"starmetal",name:"Starmetal",color:15262384,lvl:80}],oc={},ze=(s,e)=>{oc[s]={id:s,stack:!1,value:1,...e}};ze("coins",{name:"Coins",shape:"coins",color:14925898,stack:!0,value:1,examine:"Shiny and round."});ze("tinderbox",{name:"Tinderbox",shape:"box",color:8018490,value:2,examine:"Flint and steel for lighting fires."});ze("hammer",{name:"Hammer",shape:"hammer",color:7829367,value:2,examine:"For working metal at an anvil."});ze("knife",{name:"Knife",shape:"knife",color:11184810,value:3,examine:"Carves wood into bows and arrows."});ze("net",{name:"Fishing net",shape:"net",color:14209200,value:4,examine:"For scooping small fish out of shallow water."});ze("rod",{name:"Fishing rod",shape:"rod",color:9071168,value:6,examine:"For catching fish with bait."});ze("harpoon",{name:"Harpoon",shape:"harpoon",color:10132122,value:40,examine:"For big fish in deep water."});ze("bait",{name:"Worms",shape:"bait",color:12745322,stack:!0,value:1,examine:"Wriggly bait."});ze("needle",{name:"Needle",shape:"knife",color:13684944,value:2,examine:"For sewing leather."});ze("thread",{name:"Thread",shape:"bait",color:15525072,stack:!0,value:1,examine:"A spool of strong thread."});ze("chisel",{name:"Chisel",shape:"knife",color:9079434,value:3,examine:"For cutting gems."});const lc=[{id:"pine_logs",name:"Pine logs",lvl:1,xp:25,fire:40,color:9071176},{id:"oak_logs",name:"Oak logs",lvl:15,xp:38,fire:60,color:10123856},{id:"willow_logs",name:"Willow logs",lvl:30,xp:68,fire:90,color:9408346},{id:"maple_logs",name:"Maple logs",lvl:45,xp:100,fire:135,color:10508850},{id:"ironwood_logs",name:"Ironwood logs",lvl:60,xp:175,fire:200,color:4867136},{id:"emberbark_logs",name:"Emberbark logs",lvl:75,xp:250,fire:300,color:6957596}];for(const s of lc)ze(s.id,{name:s.name,shape:"logs",color:s.color,value:4+s.lvl*2,examine:"Freshly cut wood."});const hr=[{id:"minnow",name:"Minnows",lvl:1,xp:10,cookLvl:1,cookXp:30,heal:3,color:10135720,tool:"net"},{id:"perch",name:"Perch",lvl:8,xp:22,cookLvl:8,cookXp:45,heal:5,color:9083472,tool:"rod"},{id:"trout",name:"Trout",lvl:18,xp:50,cookLvl:18,cookXp:70,heal:7,color:11569802,tool:"rod"},{id:"salmon",name:"Salmon",lvl:30,xp:70,cookLvl:28,cookXp:90,heal:9,color:13664362,tool:"rod"},{id:"cod",name:"Cod",lvl:40,xp:90,cookLvl:38,cookXp:110,heal:12,color:10129520,tool:"harpoon"},{id:"eel",name:"Bog eel",lvl:50,xp:110,cookLvl:48,cookXp:130,heal:15,color:4872760,tool:"rod"},{id:"marlin",name:"Marlin",lvl:65,xp:140,cookLvl:62,cookXp:160,heal:19,color:3824266,tool:"harpoon"},{id:"cinderfin",name:"Cinderfin",lvl:80,xp:180,cookLvl:78,cookXp:210,heal:23,color:13654570,tool:"harpoon"}];for(const s of hr)ze("raw_"+s.id,{name:"Raw "+s.name.toLowerCase(),shape:"fish",color:s.color,value:2+s.lvl,examine:"Needs cooking."}),ze(s.id,{name:s.name,shape:"fish",color:fd(s.color,.65,6965800),value:4+s.lvl*1.5,food:s.heal,examine:`Heals ${s.heal}.`});ze("burnt_fish",{name:"Burnt fish",shape:"fish",color:2761760,value:0,examine:"Oops."});ze("bread",{name:"Bread",shape:"bread",color:13146714,value:12,food:6,examine:"Heals 6."});ze("berry_pie",{name:"Berry pie",shape:"pie",color:9058906,value:40,food:12,examine:"Heals 12."});ze("stew",{name:"Hearty stew",shape:"bowl",color:9067050,value:60,food:16,examine:"Heals 16."});ze("flour",{name:"Flour",shape:"sack",color:15788760,value:4,examine:"Mix with water to make dough."});ze("water_jug",{name:"Jug of water",shape:"jug",color:6990032,value:2,examine:"Fresh lake water."});ze("jug",{name:"Empty jug",shape:"jug",color:12624e3,value:1,examine:"Fill it at the lake."});ze("berries",{name:"Redberries",shape:"bait",color:11545146,value:6,food:2,examine:"Tart. Heals 2."});ze("raw_meat",{name:"Raw meat",shape:"meat",color:11553354,value:3,examine:"Needs cooking."});ze("meat",{name:"Cooked meat",shape:"meat",color:8014378,value:6,food:4,examine:"Heals 4."});const s_=[{id:"copper",name:"Copper ore",lvl:1,xp:18,color:12611642},{id:"tin",name:"Tin ore",lvl:1,xp:18,color:11579560},{id:"iron",name:"Iron ore",lvl:15,xp:35,color:8014394},{id:"coal",name:"Coal",lvl:30,xp:50,color:2236962},{id:"silver",name:"Silver ore",lvl:40,xp:55,color:14212576},{id:"gold",name:"Gold ore",lvl:50,xp:65,color:15253568},{id:"duskite",name:"Duskite ore",lvl:55,xp:80,color:4874160},{id:"emberite",name:"Emberite ore",lvl:70,xp:95,color:13650474},{id:"starmetal",name:"Starmetal ore",lvl:85,xp:125,color:15788208}];for(const s of s_)ze(s.id+"_ore",{name:s.name,shape:"ore",color:s.color,value:5+s.lvl*2,examine:"Smelt it at a furnace."});const xa=[{id:"bronze",lvl:1,xp:6,needs:{copper_ore:1,tin_ore:1}},{id:"iron",lvl:15,xp:13,needs:{iron_ore:1}},{id:"silver",lvl:20,xp:14,needs:{silver_ore:1}},{id:"steel",lvl:30,xp:18,needs:{iron_ore:1,coal_ore:2}},{id:"gold",lvl:40,xp:23,needs:{gold_ore:1}},{id:"duskite",lvl:50,xp:30,needs:{duskite_ore:1,coal_ore:4}},{id:"emberite",lvl:70,xp:38,needs:{emberite_ore:1,coal_ore:6}},{id:"starmetal",lvl:85,xp:50,needs:{starmetal_ore:1,coal_ore:8}}],r_={bronze:12089658,iron:9080208,silver:14212576,steel:12568268,gold:15253568,duskite:4874160,emberite:13124906,starmetal:15262384};for(const s of xa)ze(s.id+"_bar",{name:a_(s.id)+" bar",shape:"bar",color:r_[s.id],value:10+s.lvl*4,examine:"Ready for the anvil."});const ur=[{id:"jade",name:"Jade",lvl:20,xp:40,color:4894832},{id:"garnet",name:"Garnet",lvl:35,xp:60,color:10496570},{id:"topaz",name:"Topaz",lvl:50,xp:85,color:14721072},{id:"sapphire",name:"Sapphire",lvl:65,xp:110,color:2771632}];for(const s of ur)ze("uncut_"+s.id,{name:"Uncut "+s.name.toLowerCase(),shape:"gem",color:fd(s.color,.6,7829367),value:20+s.lvl*3,examine:"Cut it with a chisel."}),ze(s.id,{name:s.name,shape:"gem",color:s.color,value:50+s.lvl*6,examine:"Sparkly."}),ze(s.id+"_ring",{name:s.name+" ring",shape:"ring",color:s.color,value:120+s.lvl*10,equip:{slot:"ring",atk:Math.round(s.lvl/10),str:Math.round(s.lvl/12),def:Math.round(s.lvl/10)},examine:"A gold ring with a "+s.name.toLowerCase()+"."});ze("cowhide",{name:"Hide",shape:"hide",color:9071178,value:5,examine:"Tan it into leather."});ze("leather",{name:"Leather",shape:"hide",color:10516554,value:12,examine:"Soft, tough leather."});ze("bones",{name:"Bones",shape:"bones",color:15261904,value:1,examine:"Bones of something."});ze("feathers",{name:"Feathers",shape:"bait",color:15790320,stack:!0,value:1,examine:"For fletching arrows."});ze("bowstring",{name:"Bowstring",shape:"bait",color:14735552,value:10,examine:"Made from flax."});ze("flax",{name:"Flax",shape:"bait",color:6982218,value:4,examine:"Spin it into bowstring."});for(const s of qn){const e=s.lvl,t=Math.max(1,e);ze(s.id+"_axe",{name:s.name+" axe",shape:"axe",color:s.color,value:20+e*15,tool:{wc:1+qn.indexOf(s)},req:{woodcutting:t},equip:{slot:"weapon",atk:2+e/3,str:2+e/3,def:0},examine:"Chops trees. Can be held as a weapon."}),ze(s.id+"_pickaxe",{name:s.name+" pickaxe",shape:"pickaxe",color:s.color,value:20+e*15,tool:{mine:1+qn.indexOf(s)},req:{mining:t},equip:{slot:"weapon",atk:2+e/3,str:2+e/4,def:0},examine:"Breaks rocks."}),ze(s.id+"_dagger",{name:s.name+" dagger",shape:"dagger",color:s.color,value:15+e*12,req:{attack:t},equip:{slot:"weapon",atk:4+e*.8,str:3+e*.5,def:0,speed:.9},examine:"Short and quick."}),ze(s.id+"_sword",{name:s.name+" sword",shape:"sword",color:s.color,value:40+e*25,req:{attack:t},equip:{slot:"weapon",atk:7+e*1.1,str:6+e*1,def:0,speed:1},examine:"A trusty blade."}),ze(s.id+"_greatsword",{name:s.name+" greatsword",shape:"greatsword",color:s.color,value:80+e*40,req:{attack:t,strength:t},equip:{slot:"weapon",atk:9+e*1.3,str:12+e*1.5,def:0,speed:1.4,twoHanded:!0},examine:"Heavy. Needs both hands."}),ze(s.id+"_helm",{name:s.name+" helm",shape:"helm",color:s.color,value:30+e*18,req:{defence:t},equip:{slot:"head",def:3+e*.6},examine:"Protects your head."}),ze(s.id+"_shield",{name:s.name+" shield",shape:"shield",color:s.color,value:40+e*24,req:{defence:t},equip:{slot:"shield",def:6+e*1},examine:"Blocks blows."}),ze(s.id+"_body",{name:s.name+" chestplate",shape:"body",color:s.color,value:80+e*50,req:{defence:t},equip:{slot:"body",def:10+e*1.6},examine:"Heavy chest armor."}),ze(s.id+"_legs",{name:s.name+" legguards",shape:"legs",color:s.color,value:60+e*36,req:{defence:t},equip:{slot:"legs",def:7+e*1.2},examine:"Protects your legs."})}const hd=[{id:"leather",name:"Leather",lvl:1,mat:"leather",color:10516554},{id:"studded",name:"Studded",lvl:20,mat:"leather",extra:"iron_bar",color:8020552},{id:"wolfhide",name:"Wolfhide",lvl:40,mat:"wolf_pelt",color:9079430},{id:"bogscale",name:"Bogscale",lvl:60,mat:"bog_scales",color:4876858},{id:"ashweave",name:"Ashweave",lvl:80,mat:"ash_pelt",color:3812906}],ud=[["gloves","hands","gloves",1,0,1,1],["boots","feet","boots",1,2,2,1],["hood","head","helm",1,4,2,2],["chaps","legs","legs",2,6,4,3],["body","body","body",3,8,6,4]];ze("wolf_pelt",{name:"Wolf pelt",shape:"hide",color:9079430,value:40,examine:"Thick grey fur."});ze("bog_scales",{name:"Bog scales",shape:"hide",color:4876858,value:90,examine:"Slick green scales from a lurker."});ze("ash_pelt",{name:"Ash pelt",shape:"hide",color:3812906,value:180,examine:"Still warm."});for(const s of hd)for(const[e,t,n,,,i,r]of ud){const a=s.lvl,o=e==="body"?"vest":e;ze(`${s.id}_${e}`,{name:`${s.name} ${o}`,shape:n,color:s.color,value:10+a*8*(i/2),req:{archery:a,defence:Math.floor(a/2)||1},equip:{slot:t,def:Math.round(i*(1+a/18)),rng:Math.round(r*(1+a/14))},examine:`Part of the ${s.name.toLowerCase()} archer set.`})}const dd=[{id:"pine",name:"Pine",lvl:1,logs:"pine_logs",rng:6},{id:"oak",name:"Oak",lvl:15,logs:"oak_logs",rng:14},{id:"willow",name:"Willow",lvl:30,logs:"willow_logs",rng:24},{id:"maple",name:"Maple",lvl:45,logs:"maple_logs",rng:34},{id:"ironwood",name:"Ironwood",lvl:60,logs:"ironwood_logs",rng:46},{id:"emberbark",name:"Emberbark",lvl:75,logs:"emberbark_logs",rng:60}];for(const s of dd)ze(s.id+"_bow",{name:s.name+" bow",shape:"bow",color:lc.find(e=>e.id===s.logs).color,value:30+s.lvl*12,req:{archery:s.lvl},equip:{slot:"weapon",rng:s.rng,speed:1.1,ranged:!0,twoHanded:!0},examine:"Fires arrows."});ze("arrow_shafts",{name:"Arrow shafts",shape:"arrows",color:10518624,stack:!0,value:1,examine:"Add feathers and heads."});for(const s of qn.slice(0,5))ze(s.id+"_arrows",{name:s.name+" arrows",shape:"arrows",color:s.color,stack:!0,value:2+s.lvl,ammo:{str:3+s.lvl*.7},req:{archery:s.lvl},equip:{slot:"ammo"},examine:"Pointy."});for(const s of qn.slice(0,5))ze(s.id+"_arrowheads",{name:s.name+" arrowheads",shape:"arrows",color:s.color,stack:!0,value:1+s.lvl*.5,examine:"Attach to arrow shafts."});const Tt=(s,e,t,n,i)=>ze(s,{name:e,shape:t,color:n,value:0,quest:!0,examine:i});Tt("lost_ring","Lost wedding ring","ring",15253568,'Engraved: "To Mara, always."');Tt("ferry_rope","Strong rope","rope",13152384,"Good for mooring a boat.");Tt("chapel_bell","Bell clapper","hammer",12089658,"The missing piece of the chapel bell.");Tt("old_map","Torn map piece","paper",14733472,"Part of an old map.");Tt("map_piece_2","Torn map piece","paper",14733472,"Another part of the old map.");Tt("map_piece_3","Torn map piece","paper",14733472,"The last part of the old map.");Tt("full_map","Old cartographer's map","paper",15259816,"Shows a way through the Ashen Reach.");Tt("letter","Sealed letter","paper",15788248,"Addressed to the Harbormaster at Gullport.");Tt("seed_bag","Bag of seeds","sack",9075274,"Seeds for Harlow's fields.");Tt("scarecrow_hat","Straw hat","helm",14202976,"Perfect for a scarecrow.");Tt("silver_locket","Silver locket","ring",14212576,"It holds a tiny painted portrait.");Tt("troll_tooth","Huge tooth","bones",15261888,"Pulled from a cave troll.");Tt("golem_core","Golem core","gem",9075360,"It hums warmly.");Tt("bog_lily","Bog lily","bait",14739696,"A pale flower that only grows in the Mirefen.");Tt("witch_key","Rusty iron key","key",6967360,"Opens the hut in the bog.");Tt("scorpion_venom","Vial of venom","jug",9084992,"Handle with care.");Tt("ancient_coin","Ancient coin","coins",13148240,"Older than the canyons.");Tt("star_shard","Star shard","gem",15788208,"It fell from the sky.");Tt("ember_crown","Ember Crown","helm",13654570,"Taken from the Tyrant of Ash.");Tt("captain_log","Captain's logbook","paper",6965808,"Water stained, but readable.");Tt("lantern","Lantern","jug",15253600,"Burns bright in dark places.");Tt("herbs","Mountain herbs","bait",5933626,"Smells sharp and clean.");Tt("medicine","Herbal medicine","jug",6987872,"For the sick miner.");Tt("cog","Brass cog","coins",13148224,"A part for the mill.");Tt("ice_flower","Frostbloom","bait",13691135,"Cold to the touch.");Tt("pearl","Black pearl","gem",2763322,"From the deep sea.");Tt("relic","Sun relic","gem",14725184,"A carved disc of gold.");Tt("beacon_oil","Beacon oil","jug",3813408,"Thick and flammable.");function Ge(s){return oc[s]}Ge.all=()=>oc;function a_(s){return s[0].toUpperCase()+s.slice(1)}function fd(s,e,t){const n=s>>16&255,i=s>>8&255,r=s&255,a=t>>16&255,o=t>>8&255,l=t&255;return Math.round(n*e+a*(1-e))<<16|Math.round(i*e+o*(1-e))<<8|Math.round(r*e+l*(1-e))}const ki=[{id:"attack",name:"Attack",color:11553338},{id:"strength",name:"Strength",color:3836490},{id:"defence",name:"Defence",color:4876976},{id:"hitpoints",name:"Hitpoints",color:12597818},{id:"archery",name:"Archery",color:5933626},{id:"woodcutting",name:"Woodcutting",color:6982202},{id:"firemaking",name:"Firemaking",color:13662762},{id:"fishing",name:"Fishing",color:4885168},{id:"cooking",name:"Cooking",color:9063050},{id:"mining",name:"Mining",color:8022618},{id:"smithing",name:"Smithing",color:6974058},{id:"crafting",name:"Crafting",color:10516554}],Ms=100,Us=[[1,0],[10,1/3],[25,2],[50,15],[75,60],[100,200]],o_=s=>9e3*(1+s/9),Xh=s=>{for(let e=1;e<Us.length;e++){const[t,n]=Us[e-1],[i,r]=Us[e];if(s<=i){const a=(s-t)/(i-t);return n===0?r*a*a:n*Math.pow(r/n,a)}}return Us[Us.length-1][1]},va=[0,0];for(let s=2;s<=Ms+1;s++){const e=Xh(Math.min(s,Ms))-Xh(s-1);va[s]=Math.round(va[s-1]+Math.max(e,.004)*o_(s-1))}const oa=s=>va[Math.min(Ms+1,Math.max(1,s))];function yl(s){let e=1;for(;e<Ms&&s>=va[e+1];)e++;return e}function l_(s){const e=(s.attack+s.strength)*.325,t=s.archery*.49;return Math.floor((s.defence+s.hitpoints)*.25+Math.max(e,t))}const cc={toad:{name:"Marsh toad",level:2,hp:4,atk:1,str:0,def:1,speed:1.6,look:"toad",color:6982202,aggro:!1,respawn:20,drops:[["bones",1,1],["bait",[2,6],.5]]},rabbit:{name:"Hare",level:1,hp:4,atk:1,str:1,def:1,speed:1.6,look:"hare",color:10521194,aggro:!1,respawn:20,drops:[["bones",1,1],["raw_meat",1,1]]},boar:{name:"Wild boar",level:4,hp:9,atk:2,str:2,def:2,speed:1.8,look:"boar",color:5915700,aggro:!1,respawn:30,drops:[["bones",1,1],["raw_meat",1,1],["cowhide",1,.6],["coins",[2,12],.4]]},wolf:{name:"Grey wolf",level:13,hp:24,atk:12,str:12,def:10,speed:2.4,look:"wolf",color:8026744,aggro:!0,respawn:35,drops:[["bones",1,1],["wolf_pelt",1,.5],["coins",[5,25],.5]]},bandit:{name:"Road bandit",level:19,hp:32,atk:18,str:17,def:16,speed:2,look:"human",color:5913130,aggro:!0,respawn:40,drops:[["bones",1,1],["coins",[20,80],.9],["iron_dagger",1,.05],["bread",1,.2],["uncut_jade",1,.04]]},crab:{name:"Shore crab",level:9,hp:18,atk:8,str:8,def:14,speed:1.4,look:"crab",color:12606010,aggro:!1,respawn:25,drops:[["bones",1,1],["coins",[3,15],.4],["raw_cod",1,.05]]},pirate:{name:"Pirate",level:28,hp:45,atk:26,str:26,def:24,speed:2,look:"human",color:9054762,aggro:!0,respawn:45,drops:[["bones",1,1],["coins",[40,150],.9],["steel_sword",1,.03],["uncut_garnet",1,.04],["captain_log",1,0]]},troll:{name:"Cave troll",level:34,hp:70,atk:30,str:36,def:30,speed:1.6,look:"troll",color:6978154,aggro:!0,respawn:60,drops:[["bones",1,1],["coins",[50,200],.8],["coal_ore",[2,4],.3],["troll_tooth",1,0]]},golem:{name:"Stone golem",level:42,hp:90,atk:38,str:42,def:50,speed:1.3,look:"golem",color:9078144,aggro:!0,respawn:70,drops:[["iron_ore",[2,5],.6],["coins",[60,240],.7],["uncut_topaz",1,.03],["golem_core",1,0]]},lurker:{name:"Bog lurker",level:47,hp:95,atk:46,str:46,def:40,speed:1.8,look:"lurker",color:3820074,aggro:!0,respawn:60,drops:[["bones",1,1],["bog_scales",1,.5],["coins",[80,300],.8],["raw_eel",1,.3],["uncut_topaz",1,.04]]},witch:{name:"Mire witch",level:58,hp:140,atk:55,str:50,def:52,speed:1.8,look:"human",color:2767402,aggro:!0,respawn:600,boss:!0,drops:[["witch_key",1,1],["coins",[500,900],1]]},scorpion:{name:"Canyon scorpion",level:52,hp:100,atk:50,str:52,def:55,speed:2,look:"scorpion",color:10115626,aggro:!0,respawn:60,drops:[["coins",[90,300],.8],["scorpion_venom",1,0],["uncut_sapphire",1,.02]]},raider:{name:"Dune raider",level:60,hp:120,atk:58,str:58,def:56,speed:2.1,look:"human",color:11565626,aggro:!0,respawn:60,drops:[["bones",1,1],["coins",[120,420],.9],["duskite_sword",1,.02],["ancient_coin",1,.1]]},hound:{name:"Ash hound",level:68,hp:130,atk:66,str:64,def:60,speed:2.6,look:"wolf",color:3811878,aggro:!0,respawn:50,drops:[["bones",1,1],["ash_pelt",1,.5],["coins",[150,500],.8],["emberite_ore",1,.1]]},knight:{name:"Cinder knight",level:78,hp:180,atk:76,str:76,def:80,speed:1.8,look:"knight",color:2761248,aggro:!0,respawn:70,drops:[["bones",1,1],["coins",[250,800],.9],["emberite_bar",1,.1],["emberite_helm",1,.01]]},tyrant:{name:"Tyrant of Ash",level:99,hp:600,atk:90,str:92,def:92,speed:1.6,look:"tyrant",color:1709074,aggro:!0,respawn:900,boss:!0,scale:2.2,drops:[["ember_crown",1,1],["coins",[3e3,6e3],1],["starmetal_ore",[1,3],1]]}},c_={x:300,z:46},h_={x:300,z:46},gr=[{id:"brookhollow",name:"Brookhollow",x:330,z:30,region:"mirrormere"},{id:"harlow",name:"Harlow",x:1950,z:150,region:"harlow"},{id:"cragholt",name:"Cragholt",x:150,z:-2050,region:"cragholt"},{id:"gullport",name:"Gullport",x:250,z:2420,region:"saltreach"},{id:"mirewatch",name:"Mirewatch",x:-2050,z:450,region:"mirefen"},{id:"dustwell",name:"Dustwell",x:2250,z:2200,region:"redrock"},{id:"emberwatch",name:"Emberwatch Fort",x:-2150,z:-2150,region:"ashen"}],_a=[{type:"inn",x:312,z:8,rot:.2,name:"The Still Water Inn",range:!0},{type:"bank",x:350,z:0,rot:-.1},{type:"shop",x:334,z:-4,rot:-.1,shop:"brook_store",name:"Tobin's Supplies"},{type:"chapel",x:338,z:32,rot:-Math.PI/2+.1},{type:"cabin",x:350,z:46,rot:1.4},{type:"cabin",x:326,z:56,rot:1.8,wall:8016438},{type:"cabin",x:300,z:40,rot:2.6,roof:5974821},{type:"cabin",x:370,z:60,rot:1},{type:"smithy",x:372,z:18,rot:-.3},{type:"dock",x:278,z:36,rot:Math.PI/2,len:30},{type:"dock",x:8,z:192,rot:0,len:22},{type:"tent",x:18,z:206,rot:.4},{type:"bank",x:1960,z:130,rot:0},{type:"inn",x:1925,z:160,rot:Math.PI,name:"The Golden Sheaf",range:!0},{type:"shop",x:1985,z:165,rot:Math.PI,shop:"harlow_arms",name:"Harlow Arms"},{type:"shop",x:2005,z:135,rot:-Math.PI/2,shop:"harlow_general",name:"Market Stall"},{type:"smithy",x:1915,z:118,rot:.1},{type:"mill",x:2060,z:230,rot:.3},{type:"chapel",x:1950,z:205,rot:0},{type:"cabin",x:1890,z:190,rot:.5},{type:"cabin",x:2025,z:95,rot:2.2},{type:"cabin",x:2040,z:180,rot:1.6},{type:"cabin",x:1880,z:140,rot:1.2},{type:"cabin",x:1990,z:90,rot:2.9},{type:"bank",x:160,z:-2035,rot:0},{type:"smithy",x:130,z:-2070,rot:.6},{type:"inn",x:175,z:-2075,rot:Math.PI,name:"The Cold Anvil",range:!0},{type:"shop",x:120,z:-2030,rot:.3,shop:"crag_mining",name:"Pick and Lamp"},{type:"cabin",x:190,z:-2030,rot:2,roof:3095101},{type:"cabin",x:100,z:-2060,rot:1,roof:3095101},{type:"tower",x:210,z:-2100,rot:0},{type:"bank",x:270,z:2400,rot:Math.PI},{type:"inn",x:230,z:2395,rot:Math.PI,name:"The Gull and Anchor",range:!0},{type:"shop",x:295,z:2410,rot:-Math.PI/2,shop:"gull_fish",name:"Nets and Hooks"},{type:"shop",x:210,z:2420,rot:Math.PI/2,shop:"gull_craft",name:"Sailmaker"},{type:"smithy",x:300,z:2380,rot:Math.PI},{type:"dock",x:250,z:2470,rot:Math.PI,len:50},{type:"dock",x:300,z:2465,rot:Math.PI,len:34},{type:"lighthouse",x:420,z:2520,rot:0},{type:"cabin",x:190,z:2380,rot:.2},{type:"cabin",x:320,z:2420,rot:1.7},{type:"hut",x:-2040,z:440,rot:.3},{type:"hut",x:-2070,z:470,rot:2.1},{type:"hut",x:-2020,z:475,rot:4},{type:"bank",x:-2060,z:425,rot:.5},{type:"shop",x:-2080,z:445,rot:1.2,shop:"mire_herbs",name:"Root and Reed"},{type:"hut",x:-2350,z:650,rot:1,name:"Witch's hut",locked:"witch_key"},{type:"tent",x:2240,z:2190,rot:.2},{type:"tent",x:2265,z:2210,rot:2.2},{type:"tent",x:2230,z:2225,rot:4},{type:"bank",x:2275,z:2180,rot:3.6},{type:"shop",x:2215,z:2195,rot:1,shop:"dust_trader",name:"Dustwell Trader"},{type:"smithy",x:2290,z:2220,rot:3},{type:"ruin",x:2450,z:2050,rot:.4},{type:"fort",x:-2150,z:-2150,rot:.2},{type:"bank",x:-2135,z:-2135,rot:.2},{type:"smithy",x:-2170,z:-2130,rot:.2},{type:"ruin",x:-2450,z:-2420,rot:1,name:"Throne of Ash"}],pd=[{id:"ada",name:"Ada",x:14,z:200,look:{shirt:9062954,hair:11569738},talk:["Welcome to Mirrormere. Walk anywhere by tapping the ground.","Tap a tree to chop it, the lake to fish. Hold your finger down for more options."]},{id:"maren",name:"Elder Maren",x:340,z:22,look:{shirt:5913194,hair:14211280},talk:["Brookhollow has stood by this lake for three hundred years."]},{id:"pell",name:"Old Pell",x:268,z:36,look:{shirt:3824234,hair:10132122},talk:["Perch bite best off the end of the dock."]},{id:"hester",name:"Hester",x:314,z:14,look:{shirt:11557434,hair:6957594},talk:["If it swims, I can cook it."]},{id:"tobin",name:"Tobin",x:334,z:2,look:{shirt:4876858},shop:"brook_store",talk:["Tools, food and odds and ends."]},{id:"bram",name:"Bram",x:250,z:-60,look:{shirt:6957610,hair:3811866},talk:["Oaks grow thick up on the east ridge."]},{id:"wren",name:"Wren",x:372,z:26,look:{shirt:3815994,hair:2759184},talk:["Bring me copper and tin and I will show you the anvil."]},{id:"banker_b",name:"Banker",x:350,z:6,bank:!0,look:{shirt:2767450},talk:["Your things are safe with us."]},{id:"cyrus",name:"Mayor Cyrus",x:1950,z:160,look:{shirt:6957642,hair:10132122},talk:["Harlow feeds the whole valley."]},{id:"nell",name:"Farmer Nell",x:2050,z:250,look:{shirt:9075258,hair:12615744},talk:["The mill has not turned all season."]},{id:"dorran",name:"Dorran",x:1985,z:172,shop:"harlow_arms",look:{shirt:5921370},talk:["Steel and leather, fairly priced."]},{id:"lise",name:"Lise",x:2005,z:142,shop:"harlow_general",look:{shirt:3832426},talk:["Fresh bread, fresh rumors."]},{id:"captain_roe",name:"Captain Roe",x:1900,z:120,look:{shirt:2767466,hair:3811866},talk:["The roads are not safe since the bandits came."]},{id:"banker_h",name:"Banker",x:1960,z:136,bank:!0,look:{shirt:2767450}},{id:"greta",name:"Foreman Greta",x:140,z:-2045,look:{shirt:8018474,hair:9058842},talk:["Mind the trolls in the lower quarry."]},{id:"osk",name:"Osk",x:120,z:-2024,shop:"crag_mining",look:{shirt:4868666}},{id:"ivo",name:"Ivo the Sick",x:102,z:-2054,look:{shirt:6974042,hair:5917242},talk:["*cough* ... the mine air ... *cough*"]},{id:"sage_tamsin",name:"Sage Tamsin",x:212,z:-2092,look:{shirt:3820154,hair:14737632},talk:["The stars fall where they please."]},{id:"banker_c",name:"Banker",x:160,z:-2029,bank:!0,look:{shirt:2767450}},{id:"harbormaster",name:"Harbormaster Vane",x:255,z:2440,look:{shirt:1714762,hair:5921370},talk:["Ships come and go. Mostly go."]},{id:"maeve",name:"Maeve",x:295,z:2416,shop:"gull_fish",look:{shirt:3828362}},{id:"jory",name:"Jory",x:210,z:2426,shop:"gull_craft",look:{shirt:9071178}},{id:"keeper_ash",name:"Keeper Lund",x:415,z:2512,look:{shirt:4868682,hair:12632256},talk:["The light has never gone out. Not once."]},{id:"banker_g",name:"Banker",x:270,z:2394,bank:!0,look:{shirt:2767450}},{id:"fen",name:"Fen",x:-2045,z:455,look:{shirt:3820074,hair:2763290},talk:["Keep to the boardwalks if you value your boots."]},{id:"old_moss",name:"Old Moss",x:-2080,z:452,shop:"mire_herbs",look:{shirt:5925434,hair:11579552}},{id:"banker_m",name:"Banker",x:-2060,z:431,bank:!0,look:{shirt:2767450}},{id:"sela",name:"Sela",x:2245,z:2200,look:{shirt:11565642,hair:1710618},talk:["The canyons hide old things."]},{id:"hakim",name:"Hakim",x:2215,z:2201,shop:"dust_trader",look:{shirt:9062954}},{id:"banker_d",name:"Banker",x:2275,z:2186,bank:!0,look:{shirt:2767450}},{id:"commander",name:"Commander Thane",x:-2145,z:-2145,look:{shirt:5904922,hair:4868682},talk:["Hold the wall. Always hold the wall."]},{id:"banker_e",name:"Banker",x:-2135,z:-2129,bank:!0,look:{shirt:2767450}}],md=[{kind:"pine",x:140,z:250,n:12,r:60},{kind:"pine",x:-120,z:240,n:10,r:50},{kind:"pine",x:260,z:120,n:8,r:40},{kind:"oak",x:420,z:-60,n:8,r:50},{kind:"oak",x:260,z:-60,n:5,r:30},{kind:"fish_net",x:20,z:168,n:3,r:25,water:!0},{kind:"fish_rod",x:252,z:36,n:2,r:10,water:!0},{kind:"fish_trout",x:-20,z:-170,n:2,r:20,water:!0},{kind:"copper",x:-360,z:60,n:5,r:18},{kind:"tin",x:-350,z:90,n:5,r:18},{kind:"berry",x:200,z:260,n:6,r:40},{kind:"oak",x:1700,z:300,n:10,r:80},{kind:"maple",x:2350,z:-150,n:8,r:70},{kind:"flax",x:2100,z:330,n:10,r:40},{kind:"wheat",x:1820,z:260,n:8,r:40},{kind:"iron",x:1650,z:-250,n:4,r:20},{kind:"copper",x:1680,z:-220,n:3,r:15},{kind:"tin",x:1630,z:-210,n:3,r:15},{kind:"iron",x:-250,z:-2230,n:8,r:35},{kind:"coal",x:-230,z:-2280,n:8,r:35},{kind:"silver",x:-290,z:-2260,n:4,r:25},{kind:"gold",x:400,z:-2300,n:4,r:25},{kind:"gem_rock",x:380,z:-2250,n:3,r:20},{kind:"pine",x:0,z:-1850,n:10,r:80},{kind:"herb",x:300,z:-1900,n:5,r:40},{kind:"fish_sea",x:230,z:2520,n:3,r:30,water:!0},{kind:"fish_deep",x:360,z:2600,n:3,r:40,water:!0},{kind:"fish_salmon",x:120,z:2480,n:3,r:30,water:!0},{kind:"willow",x:-100,z:2350,n:8,r:60},{kind:"pine",x:500,z:2150,n:8,r:70},{kind:"willow",x:-1900,z:350,n:10,r:80},{kind:"fish_eel",x:-2150,z:550,n:3,r:80,water:!0},{kind:"bog_lily",x:-2300,z:600,n:5,r:80},{kind:"coal",x:-1750,z:700,n:4,r:20},{kind:"ironwood",x:2100,z:2e3,n:8,r:70},{kind:"duskite",x:2450,z:2300,n:5,r:25},{kind:"gold",x:2350,z:2400,n:4,r:25},{kind:"gem_rock",x:2400,z:2100,n:4,r:30},{kind:"coal",x:2500,z:2250,n:5,r:25},{kind:"emberbark",x:-2e3,z:-2300,n:6,r:60},{kind:"emberite",x:-2350,z:-2050,n:5,r:25},{kind:"fish_lava",x:-2300,z:-2300,n:3,r:50,water:"lava"},{kind:"starmetal",x:-2500,z:-1900,n:2,r:15}],u_=[{kind:"furnace",x:376,z:14},{kind:"anvil",x:368,z:14},{kind:"furnace",x:1919,z:110},{kind:"anvil",x:1911,z:112},{kind:"furnace",x:134,z:-2078},{kind:"anvil",x:126,z:-2076},{kind:"furnace",x:304,z:2372},{kind:"anvil",x:296,z:2372},{kind:"furnace",x:2294,z:2212},{kind:"anvil",x:2286,z:2214},{kind:"furnace",x:-2174,z:-2122},{kind:"anvil",x:-2166,z:-2122},{kind:"campfire",x:12,z:198},{kind:"spinning_wheel",x:2055,z:222},{kind:"tanner",x:2010,z:170},{kind:"meteor",x:-2510,z:-1890}],gd=[{m:"rabbit",x:120,z:300,n:5,r:60},{m:"toad",x:-150,z:120,n:5,r:50},{m:"boar",x:480,z:-120,n:5,r:70},{m:"wolf",x:-380,z:-280,n:5,r:70},{m:"bandit",x:1100,z:230,n:4,r:60},{m:"boar",x:1700,z:420,n:4,r:70},{m:"bandit",x:1950,z:800,n:4,r:70},{m:"wolf",x:-250,z:-1300,n:5,r:80},{m:"troll",x:-280,z:-2350,n:4,r:50},{m:"golem",x:450,z:-2350,n:3,r:50},{m:"crab",x:50,z:2560,n:6,r:80},{m:"pirate",x:700,z:2480,n:4,r:60},{m:"toad",x:-1800,z:300,n:5,r:80},{m:"lurker",x:-2300,z:300,n:5,r:120},{m:"witch",x:-2360,z:670,n:1,r:5},{m:"scorpion",x:2400,z:1900,n:5,r:90},{m:"raider",x:2550,z:2350,n:4,r:80},{m:"hound",x:-1950,z:-1900,n:5,r:100},{m:"knight",x:-2350,z:-2300,n:4,r:70},{m:"tyrant",x:-2450,z:-2440,n:1,r:4}],qh={brook_store:{name:"Tobin's Supplies",stock:["bronze_axe","bronze_pickaxe","net","rod","bait","tinderbox","hammer","knife","jug","bread","bronze_dagger"]},harlow_arms:{name:"Harlow Arms",stock:["bronze_sword","iron_sword","iron_helm","iron_shield","iron_body","iron_legs","pine_bow","oak_bow","bronze_arrows","iron_arrows","iron_axe","iron_pickaxe"]},harlow_general:{name:"Market Stall",stock:["bread","flour","jug","thread","needle","feathers","berry_pie","tinderbox"]},crag_mining:{name:"Pick and Lamp",stock:["iron_pickaxe","steel_pickaxe","hammer","chisel","bread","stew"]},gull_fish:{name:"Nets and Hooks",stock:["net","rod","harpoon","bait","feathers"]},gull_craft:{name:"Sailmaker",stock:["needle","thread","leather","chisel","leather_gloves","leather_boots","ferry_rope"]},mire_herbs:{name:"Root and Reed",stock:["stew","berry_pie","bait","steel_axe","willow_logs"]},dust_trader:{name:"Dustwell Trader",stock:["steel_sword","steel_body","steel_legs","steel_helm","steel_shield","willow_bow","steel_arrows","stew","duskite_pickaxe"]}};function Ti(s,e=!1){const t=s[0].index!==null,n=new Set(Object.keys(s[0].attributes)),i=new Set(Object.keys(s[0].morphAttributes)),r={},a={},o=s[0].morphTargetsRelative,l=new zt;l.morphTargetsRelative=o;let c=0;for(let h=0;h<s.length;++h){const d=s[h];let f=0,u=0;if(t!==(d.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(const p in d.attributes){if(!n.has(p))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+'. All geometries must have compatible attributes; make sure "'+p+'" attribute exists among all geometries, or in none of them.'),null;r[p]===void 0&&(r[p]=[]),r[p].push(d.attributes[p]),f++}if(f!==n.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". Make sure all geometries have the same number of attributes."),null;if(o!==d.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(const p in d.morphAttributes){if(!i.has(p))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+".  .morphAttributes must be consistent throughout all geometries."),null;if(d.morphAttributes[p].length!==s[0].morphAttributes[p].length)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+'. All geometries must have the same number of morph targets for the "'+p+'" morph attribute.'),null;a[p]===void 0&&(a[p]=[]),a[p].push(d.morphAttributes[p]),u++}if(u!==i.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". Make sure all geometries have the same number of morph attributes."),null;if(e){let p;if(t)p=d.index.count;else if(d.attributes.position!==void 0)p=d.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". The geometry must have either an index or a position attribute"),null;l.addGroup(c,p,h),c+=p}}if(t){let h=0;const d=[];for(let f=0;f<s.length;++f){const u=s[f].index;for(let p=0;p<u.count;++p)d.push(u.getX(p)+h);h+=s[f].attributes.position.count}l.setIndex(d)}for(const h in r){const d=Yh(r[h]);if(!d)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" attribute."),null;l.setAttribute(h,d)}for(const h in a){const d=a[h][0].length;if(d!==0){l.morphAttributes=l.morphAttributes||{},l.morphAttributes[h]=[];for(let f=0;f<d;++f){const u=[];for(let v=0;v<a[h].length;++v)u.push(a[h][v][f]);const p=Yh(u);if(!p)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" morphAttribute."),null;l.morphAttributes[h].push(p)}}}return l}function Yh(s){let e,t,n,i=-1,r=0;for(let c=0;c<s.length;++c){const h=s[c];if(e===void 0&&(e=h.array.constructor),e!==h.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(t===void 0&&(t=h.itemSize),t!==h.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(n===void 0&&(n=h.normalized),n!==h.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(i===-1&&(i=h.gpuType),i!==h.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;r+=h.count*t}const a=new e(r),o=new gn(a,t,n);let l=0;for(let c=0;c<s.length;++c){const h=s[c];if(h.isInterleavedBufferAttribute){const d=l/t;for(let f=0,u=h.count;f<u;f++)for(let p=0;p<t;p++){const v=h.getComponent(f,p);o.setComponent(f+d,p,v)}}else a.set(h.array,l);l+=h.count*t}return i!==void 0&&(o.gpuType=i),o}const xd=Math.sqrt(3),d_=.5*(xd-1),Fs=(3-xd)/6,$h=s=>Math.floor(s)|0,Zh=new Float64Array([1,1,-1,1,1,-1,-1,-1,1,0,-1,0,1,0,-1,0,0,1,0,-1,0,1,0,-1]);function vd(s=Math.random){const e=f_(s),t=new Float64Array(e).map(i=>Zh[i%12*2]),n=new Float64Array(e).map(i=>Zh[i%12*2+1]);return function(r,a){let o=0,l=0,c=0;const h=(r+a)*d_,d=$h(r+h),f=$h(a+h),u=(d+f)*Fs,p=d-u,v=f-u,m=r-p,g=a-v;let _,w;m>g?(_=1,w=0):(_=0,w=1);const y=m-_+Fs,E=g-w+Fs,T=m-1+2*Fs,x=g-1+2*Fs,b=d&255,D=f&255;let R=.5-m*m-g*g;if(R>=0){const H=b+e[D],L=t[H],B=n[H];R*=R,o=R*R*(L*m+B*g)}let I=.5-y*y-E*E;if(I>=0){const H=b+_+e[D+w],L=t[H],B=n[H];I*=I,l=I*I*(L*y+B*E)}let U=.5-T*T-x*x;if(U>=0){const H=b+1+e[D+1],L=t[H],B=n[H];U*=U,c=U*U*(L*T+B*x)}return 70*(o+l+c)}}function f_(s){const t=new Uint8Array(512);for(let n=0;n<512/2;n++)t[n]=n;for(let n=0;n<512/2-1;n++){const i=n+~~(s()*(256-n)),r=t[n];t[n]=t[i],t[i]=r}for(let n=256;n<512;n++)t[n]=t[n-256];return t}function Gi(s){let e=s>>>0;return function(){e|=0,e=e+1831565813|0;let t=Math.imul(e^e>>>15,1|e);return t=t+Math.imul(t^t>>>7,61|t)^t,((t^t>>>14)>>>0)/4294967296}}const Jt=Gi(20261214),_d=vd(Gi(7)),p_=vd(Gi(11)),oi=(s,e)=>_d(s,e);function Ot(s,e,t=5){let n=0,i=.5,r=1,a=0;for(let o=0;o<t;o++)n+=i*_d(s*r,e*r),a+=i,i*=.5,r*=2.03;return n/a}function hc(s,e,t=6){let n=0,i=.5,r=1,a=1,o=0;for(let l=0;l<t;l++){let c=1-Math.abs(p_(s*r,e*r));c*=c,c*=a,a=Math.min(1,Math.max(0,c*1.6)),n+=c*i,o+=i,i*=.5,r*=2.1}return n/o}const Ke=(s,e,t)=>{const n=Math.min(1,Math.max(0,(t-s)/(e-s)));return n*n*(3-2*n)},mn=(s,e,t)=>s+(e-s)*t,m_={half:4096},Ia=[{id:"mirrormere",name:"Mirrormere Valley",x:0,z:0,r0:480,r1:900,level:"1+"},{id:"harlow",name:"Harlow Fields",x:1950,z:150,r0:750,r1:1250,level:"5+"},{id:"cragholt",name:"Cragholt Highlands",x:150,z:-2050,r0:650,r1:1100,level:"20+"},{id:"saltreach",name:"Saltreach Coast",x:250,z:2250,r0:800,r1:1300,level:"10+"},{id:"mirefen",name:"Mirefen",x:-2050,z:450,r0:700,r1:1150,level:"30+"},{id:"redrock",name:"Redrock Badlands",x:2250,z:2200,r0:650,r1:1100,level:"40+"},{id:"ashen",name:"The Ashen Reach",x:-2150,z:-2150,r0:650,r1:1100,level:"60+"}],Md=[[[60,330],[420,330],[900,260],[1350,180],[1750,160]],[[-180,-120],[-330,-500],[-260,-1e3],[-60,-1450],[120,-1800]],[[40,420],[80,900],[180,1450],[260,1900]],[[-320,160],[-800,260],[-1300,380],[-1750,430]],[[1950,500],[2100,1100],[2200,1750]],[[700,2300],[1300,2250],[1850,2200]],[[-1950,-50],[-2050,-700],[-2100,-1350],[-2120,-1800]]],Kr={x:0,z:0,a:300,b:175};function yd(s,e){const t=s-Kr.x,n=e-Kr.z,i=oi(s*.0035,e*.0035)*.13+oi(s*.011,e*.011)*.04;return Math.sqrt((t/Kr.a)**2+(n/Kr.b)**2)+i}function g_(s,e){const t=yd(s,e),n=Ke(.93,1.1,t),i=-1.2-17*Ke(.97,.35,t);let r=1.4+Ot(s*.006,e*.006,4)*3.5+Math.max(0,Ot(s*.0021+9,e*.0021,4))*14;r+=Ke(1.12,1.9,t)*(14+Ot(s*.004,e*.004,4)*12);const a=Ke(-.05,-.75,e/Math.max(1,Math.hypot(s,e))),o=1-Ke(120,330,Math.abs(s+20)),l=a*o;if(l>0){const f=Ke(1.03,1.16,t),u=150+Ot(s*.01,e*.01,3)*10;r=mn(r,Math.max(r,u*f+r*(1-f)),l*(1-Ke(1.6,2.2,t)))}const c=1-Ke(18,55,Math.hypot(s-10,e-205));r=mn(r,1.9,c*n);let h=mn(i,r,n);const d=1-Ke(48,92,Math.hypot(s-335,e-30));return h=mn(h,2.2+Ot(s*.02,e*.02,2)*.5,d),h}function x_(s,e){let t=6+Ot(s*.0025,e*.0025,4)*10+Ot(s*.01,e*.01,2)*1.5;const n=1-Ke(90,220,Math.hypot(s-1950,e-150));return t=mn(t,5,n),t}function v_(s,e){let t=95+Ot(s*.004,e*.004,4)*20+Math.pow(hc(s*.003,e*.003),2)*140;const n=1-Ke(70,180,Math.hypot(s-150,e+2050));t=mn(t,92,n);const i=1-Ke(60,150,Math.hypot(s+250,e+2250));return t-=i*28,t}function __(s,e){let t=12+Ot(s*.003,e*.003,4)*12-Ke(1900,2550,e)*14;const n=1-Ke(70,170,Math.hypot(s-250,e-2420));return t=mn(t,2.2,n),t}function M_(s,e){let n=1+Ot(s*.006,e*.006,5)*3.2+Ot(s*.03,e*.03,2)*.4;const i=1-Ke(60,140,Math.hypot(s+2050,e-450));return n=mn(n,2.4,i),n}function y_(s,e){const t=Ot(s*.0025,e*.0025,4)*.5+.5,n=Math.floor(t*6)/6,i=t*6-Math.floor(t*6);let r=18+(n+Ke(.82,.98,i)/6)*120;const a=1-Ke(60,150,Math.hypot(s-2250,e-2200));return r=mn(r,22,a),r}function S_(s,e){let t=30+Ot(s*.004,e*.004,5)*34+Math.pow(hc(s*.006,e*.006),3)*40;const n=1-Ke(60,140,Math.hypot(s+2150,e+2150));return t=mn(t,40,n),t}const b_={mirrormere:g_,harlow:x_,cragholt:v_,saltreach:__,mirefen:M_,redrock:y_,ashen:S_};function w_(s,e){return 170+hc(s*.0016,e*.0016)*460+Ot(s*7e-4,e*7e-4,3)*90}function T_(s,e,t,n,i,r){const a=i-t,o=r-n,l=Math.max(0,Math.min(1,((s-t)*a+(e-n)*o)/(a*a+o*o)));return[Math.hypot(s-t-a*l,e-n-o*l),l]}function uc(s,e){let t=1e9,n=0;for(const i of Md)for(let r=0;r<i.length-1;r++){const[a,o]=[i[r],i[r+1]];if(s<Math.min(a[0],o[0])-120||s>Math.max(a[0],o[0])+120||e<Math.min(a[1],o[1])-120||e>Math.max(a[1],o[1])+120)continue;const[l,c]=T_(s,e,a[0],a[1],o[0],o[1]);if(l<t){t=l;const h=Ma(a[0],a[1],!0),d=Ma(o[0],o[1],!0);n=mn(h,d,c)}}return{d:t,h:n}}const mo=new Map;function Ma(s,e,t=!1){if(t){const r=s+","+e;if(mo.has(r))return mo.get(r);const a=Math.max(2.5,Ma(s,e));return mo.set(r,a),a}let n=w_(s,e);for(const r of Ia){const a=Math.hypot(s-r.x,e-r.z)+oi(s*.002+r.x,e*.002)*160,o=Ke(r.r1,r.r0,a);o<=0||(n=mn(n,b_[r.id](s,e),o))}const i=Math.max(Math.abs(s),e<0?-e:0);return n+=Ke(3300,3900,i)*500,n}function Sd(s,e){return Ke(2520,2780,e+oi(s*.0015,3.3)*180+oi(s*.006,1.7)*40)}function Bt(s,e){let t=Ma(s,e);const n=uc(s,e);if(n.d<70){const r=1-Ke(7,70,n.d);t=mn(t,n.h+Ot(s*.01,e*.01,2)*2,r)}const i=Sd(s,e);return i>0&&(t=mn(t,-16+Ot(s*.004,e*.004,3)*4,i)),t}function bd(s,e){return uc(s,e).d<4.5}function dc(s,e){let t=null,n=1e9;for(const i of Ia){const r=Math.hypot(s-i.x,e-i.z)/i.r1;r<n&&(n=r,t=i)}return n<1.05?t:null}function fc(s,e){const t={};for(const n of Ia){const i=Math.hypot(s-n.x,e-n.z)+oi(s*.002+n.x,e*.002)*160;t[n.id]=Ke(n.r1,n.r0,i)}return t}function Sl(s,e){const n=Bt(s+2,e)-Bt(s-2,e),i=Bt(s,e+2)-Bt(s,e-2);return 1-4/Math.hypot(n,4,i)}const E_={waterfall:{x:-20,z:-205}};function xn(s,e){const t=s.attributes.position.count,n=new Float32Array(t*3),i=new Re(e);for(let r=0;r<t;r++){const a=s.attributes.position.getY(r),o=.75+.35*Math.min(1,Math.max(0,a));n[r*3]=i.r*o,n[r*3+1]=i.g*o,n[r*3+2]=i.b*o}return s.setAttribute("color",new gn(n,3)),s}function Na(s,e,t){const n=s.attributes.position;for(let i=0;i<n.count;i++)n.setX(i,n.getX(i)+(t()-.5)*e),n.setZ(i,n.getZ(i)+(t()-.5)*e);return s.computeVertexNormals(),s}function wd(s=1){const e=(()=>{let a=s*9301;return()=>(a=(a*9301+49297)%233280)/233280})(),t=[],n=new Ye(.025,.04,.3,6).translate(0,.15,0);t.push(xn(n,4863268));const i=5;for(let a=0;a<i;a++){const o=a/(i-1),l=.27*(1-o*.78),c=.34*(1-o*.35),h=new rn(l,c,9,2,!0);Na(h,.03,e),h.translate(0,.2+o*.66+c/2,0),t.push(xn(h,a%2?3033898:3494701))}const r=Ti(t.map(a=>a.index?a.toNonIndexed():a));return r.computeVertexNormals(),r}function bl(){const s=[];s.push(xn(new Ye(.05,.08,.5,7).translate(0,.25,0),5915440));const e=[[0,.72,0,.3],[.17,.62,.08,.22],[-.16,.64,-.06,.23],[.02,.88,-.1,.2],[-.05,.6,.18,.2]];for(const[n,i,r,a]of e){const o=new pr(a,1);Na(o,.04,Math.random),s.push(xn(o.translate(n,i,r),5008172))}const t=Ti(s.map(n=>n.index?n.toNonIndexed():n));return t.computeVertexNormals(),t}const ya={cam:{value:new C},target:{value:new C(0,-1e5,0)}};function Td(s){const e=s.onBeforeCompile;return s.onBeforeCompile=(t,n)=>{e?.call(s,t,n),t.uniforms.stCam=ya.cam,t.uniforms.stTarget=ya.target,t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vStW;`).replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
{ vec4 wq = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
 wq = instanceMatrix * wq;
#endif
 vStW = (modelMatrix * wq).xyz; }`),t.fragmentShader=t.fragmentShader.replace("#include <common>",`#include <common>
varying vec3 vStW; uniform vec3 stCam; uniform vec3 stTarget;`).replace("void main() {",`void main() {
        {
          vec3 seg = stTarget - stCam; float L2 = dot(seg, seg);
          float t = clamp(dot(vStW - stCam, seg) / L2, 0.0, 1.0);
          float dl = length(vStW - (stCam + seg * t));
          float fade = (1.0 - smoothstep(2.5, 6.0, dl)) * step(t, 0.93) * smoothstep(0.0, 0.05, t);
          fade = max(fade, 1.0 - smoothstep(4.0, 12.0, length(vStW - stCam)));
          vec2 q = floor(gl_FragCoord.xy);
          float dith = fract(q.x * 0.5 + q.y * 0.25 + fract(q.y * 0.5) * 0.5) ;
          if (fade > 0.0 && dith < fade * 0.85) discard;
        }`)},s.customProgramCacheKey=()=>"seethrough",s}let A_=null;function wl(){return A_||=Td(new wn({vertexColors:!0,roughness:.9,flatShading:!0}))}function Tl(){const s=[xn(new Ye(.03,.06,.9,5).translate(0,.45,0),3879468)],e=[[.5,.6,.9],[.65,-.7,2.4],[.78,.5,4],[.4,-.5,5.2]];for(const[n,i,r]of e){const a=new Ye(.012,.025,.4,4).translate(0,.2,0);a.rotateZ(i),a.rotateY(r),a.translate(0,n,0),s.push(xn(a,3879468))}const t=Ti(s.map(n=>n.index?n.toNonIndexed():n));return t.computeVertexNormals(),t}function El(){const s=[xn(new Ye(.05,.09,.55,6).translate(0,.27,0),4865324)],e=new An(.42,8,6,0,Math.PI*2,0,Math.PI*.62);e.scale(1,.9,1),e.translate(0,.55,0),Na(e,.05,Math.random),s.push(xn(e,6123054));const t=Ti(s.map(n=>n.index?n.toNonIndexed():n));return t.computeVertexNormals(),t}function Kh(){const s=[xn(new Ye(.08,.09,1,7).translate(0,.5,0),5208634)];for(const[t,n]of[[1,.45],[-1,.6]]){const i=new Ye(.05,.05,.3,6).translate(0,.15,0);i.translate(t*.16,n,0);const r=new Ye(.05,.05,.16,6).rotateZ(Math.PI/2).translate(t*.1,n,0);s.push(xn(i,5208634),xn(r,5208634))}const e=Ti(s.map(t=>t.index?t.toNonIndexed():t));return e.computeVertexNormals(),e}function Xs(s=4876842){const e=[];for(const[n,i,r,a]of[[0,.25,0,.35],[.25,.2,.1,.25],[-.22,.18,-.08,.26]]){const o=new pr(a,0);Na(o,.05,Math.random),e.push(xn(o.translate(n,i,r),s))}const t=Ti(e.map(n=>n.index?n.toNonIndexed():n));return t.computeVertexNormals(),t}function R_(){const s=[xn(new rn(.26,.6,6).translate(0,.45,0),3033898),xn(new rn(.16,.45,6).translate(0,.8,0),3494701)],e=Ti(s.map(t=>t.index?t.toNonIndexed():t));return e.computeVertexNormals(),e}const Jh={pine:{geo:()=>wd(1),far:R_,size:[11,24]},oak:{geo:bl,far:bl,size:[8,13]},dead:{geo:Tl,far:Tl,size:[5,9]},willow:{geo:El,far:El,size:[7,11]},cactus:{geo:Kh,far:Kh,size:[2.5,5]},bush:{geo:()=>Xs(),far:()=>Xs(),size:[1.2,2.4]},scrub:{geo:()=>Xs(8022586),far:()=>Xs(8022586),size:[.8,1.6]}},go=new Map;function Wn(s,{metal:e=0,rough:t=.75,emissive:n=0}={}){const i=`${s}|${e}|${t}|${n}`;return go.has(i)||go.set(i,new wn({color:s,metalness:e,roughness:t,flatShading:!0,emissive:n?s:0,emissiveIntensity:n})),go.get(i)}const Me=(s,e,t,n=[0,0,0],i=[0,0,0])=>{const r=new ut(s,Wn(e,t));return r.position.set(...n),r.rotation.set(...i),r.castShadow=!0,r},Os=6965802,bt={metal:.6,rough:.35};function Al(s){const e=Ge(s),t=e.color,n=new Qe;switch(e.shape){case"axe":n.add(Me(new oe(.07,.9,.07),Os,{},[0,.35,0]),Me(new oe(.06,.22,.28),t,bt,[0,.72,.12]));break;case"pickaxe":n.add(Me(new oe(.07,.9,.07),Os,{},[0,.35,0]),Me(new oe(.06,.08,.7),t,bt,[0,.76,0],[.25,0,0]));break;case"sword":n.add(Me(new oe(.06,.18,.06),3811866,{},[0,.05,0]),Me(new oe(.06,.06,.28),5917242,bt,[0,.16,0]),Me(new oe(.03,.85,.11),t,bt,[0,.62,0]));break;case"greatsword":n.add(Me(new oe(.07,.32,.07),3811866,{},[0,.1,0]),Me(new oe(.07,.07,.4),5917242,bt,[0,.28,0]),Me(new oe(.04,1.3,.16),t,bt,[0,.95,0]));break;case"dagger":n.add(Me(new oe(.05,.14,.05),3811866,{},[0,.04,0]),Me(new oe(.03,.4,.09),t,bt,[0,.32,0]));break;case"knife":n.add(Me(new oe(.05,.14,.05),3811866,{},[0,.04,0]),Me(new oe(.02,.22,.06),t,bt,[0,.22,0]));break;case"hammer":n.add(Me(new oe(.06,.5,.06),Os,{},[0,.2,0]),Me(new oe(.14,.14,.26),t,bt,[0,.46,0]));break;case"rod":n.add(Me(new Ye(.015,.03,1.6,5),t,{},[0,.75,0]),Me(new Ye(.05,.05,.08,8),4473924,bt,[.05,.2,0],[0,0,Math.PI/2]));break;case"harpoon":n.add(Me(new Ye(.025,.025,1.3,5),Os,{},[0,.55,0]),Me(new rn(.06,.25,4),t,bt,[0,1.3,0]));break;case"net":n.add(Me(new Ye(.02,.02,.8,5),Os,{},[0,.3,0]),Me(new Bn(.2,.02,4,10),t,{},[0,.85,0],[Math.PI/2,0,0]));break;case"bow":{const i=new Bn(.55,.03,4,12,Math.PI*.8);i.rotateZ(Math.PI*.1),n.add(Me(i,t,{},[-.45,.35,0])),n.add(Me(new oe(.01,.95,.01),15261896,{},[0,.35,0]));break}case"shield":n.add(Me(new Ye(.38,.38,.06,10),t,bt,[0,0,0],[Math.PI/2,0,0]),Me(new Ye(.1,.1,.08,8),5917242,bt,[0,0,.03],[Math.PI/2,0,0]));break;case"helm":n.add(Me(new Ye(.26,.28,.26,8),t,bt,[0,.13,0]),Me(new oe(.06,.1,.3),t,bt,[0,.3,0]));break;case"body":n.add(Me(new oe(.66,.72,.4),t,bt),Me(new oe(.24,.2,.42),t,bt,[-.42,.26,0]),Me(new oe(.24,.2,.42),t,bt,[.42,.26,0]));break;case"legs":n.add(Me(new oe(.26,.8,.28),t,bt,[-.16,0,0]),Me(new oe(.26,.8,.28),t,bt,[.16,0,0]),Me(new oe(.6,.16,.3),t,bt,[0,.36,0]));break;case"boots":n.add(Me(new oe(.22,.2,.36),t,{},[-.15,0,.05]),Me(new oe(.22,.2,.36),t,{},[.15,0,.05]));break;case"gloves":n.add(Me(new oe(.2,.26,.12),t,{},[-.14,0,0]),Me(new oe(.2,.26,.12),t,{},[.14,0,0]));break;case"logs":for(const[i,r]of[[-.14,0],[.14,0],[0,.22]])n.add(Me(new Ye(.13,.13,.7,8),t,{},[i,r,0],[Math.PI/2,0,.2]),Me(new Ye(.1,.1,.71,8),14203008,{},[i,r,0],[Math.PI/2,0,.2]));break;case"fish":{const i=new An(.3,8,6);i.scale(1.5,.6,.35),n.add(Me(i,t,{rough:.4}),Me(new rn(.16,.24,4),t,{rough:.4},[-.52,0,0],[0,0,Math.PI/2])),n.add(Me(new oe(.05,.05,.12),1118481,{},[.3,.05,0]));break}case"ore":{const i=new gs(.3,0);n.add(Me(i,6972512));for(const[r,a,o]of[[.12,.15,.18],[-.15,.05,.2],[.05,-.1,.24]])n.add(Me(new ds(.08),t,{metal:.3,rough:.4},[r,a,o]));break}case"bar":{const i=new Ye(.22,.3,.18,4);i.rotateY(Math.PI/4),i.scale(1.6,1,.8),n.add(Me(i,t,bt));break}case"gem":n.add(Me(new ds(.25,0),t,{metal:.1,rough:.15}));break;case"ring":n.add(Me(new Bn(.2,.05,6,14),14729296,bt),Me(new ds(.08),t,{rough:.2},[0,.24,0]));break;case"coins":for(let i=0;i<4;i++)n.add(Me(new Ye(.18,.18,.05,10),t,bt,[i%2*.12-.06,i*.06,i%3*.05]));break;case"bones":n.add(Me(new Ye(.05,.05,.6,5),t,{},[0,0,0],[0,0,1.2]),Me(new An(.09,6,4),t,{},[.27,.12,0]),Me(new An(.09,6,4),t,{},[-.27,-.12,0]));break;case"meat":{const i=new An(.28,7,5);i.scale(1.2,.7,.8),n.add(Me(i,t),Me(new Ye(.04,.04,.3,5),15261904,{},[.35,0,0],[0,0,Math.PI/2]));break}case"bread":{const i=new An(.3,8,6);i.scale(1.4,.6,.8),n.add(Me(i,t));break}case"pie":n.add(Me(new Ye(.34,.28,.14,10),13146714),Me(new Ye(.3,.3,.02,10),t,{},[0,.07,0]));break;case"bowl":n.add(Me(new An(.32,10,6,0,Math.PI*2,Math.PI/2,Math.PI/2),9071178),Me(new Ye(.3,.3,.02,10),t,{},[0,-.02,0]));break;case"jug":n.add(Me(new Ye(.16,.24,.45,8),t,{rough:.4}),Me(new Ye(.1,.14,.12,8),t,{rough:.4},[0,.28,0]));break;case"sack":n.add(Me(new An(.3,7,6),t),Me(new Ye(.06,.12,.14,6),t,{},[0,.32,0]));break;case"hide":n.add(Me(new oe(.7,.04,.5),t));break;case"paper":n.add(Me(new oe(.5,.02,.62),t),Me(new Ye(.05,.05,.52,6),t,{},[0,.03,.3],[0,0,Math.PI/2]));break;case"key":n.add(Me(new Bn(.1,.03,4,8),t,bt,[0,.25,0]),Me(new oe(.04,.4,.04),t,bt),Me(new oe(.12,.04,.04),t,bt,[.06,-.15,0]));break;case"rope":n.add(Me(new Bn(.22,.05,5,14),t),Me(new Bn(.16,.05,5,14),t,{},[0,.06,0]));break;case"arrows":for(let i=0;i<3;i++)n.add(Me(new Ye(.015,.015,.8,4),10518624,{},[i*.08-.08,0,0],[0,0,.5]),Me(new rn(.035,.1,4),t,bt,[i*.08-.08-.19,.35,0],[0,0,.5]));break;case"box":n.add(Me(new oe(.4,.22,.3),t),Me(new oe(.12,.05,.1),10066329,bt,[0,.13,0]));break;default:n.add(Me(new An(.14,6,5),t))}return n}const xo=new Map;let vo=null;function C_(s,e){if(xo.has(e))return xo.get(e);if(!vo){const g=new fl;g.add(new Zu(16777215,4478310,1.6));const _=new Qu(16777215,2.2);_.position.set(2,3,4),g.add(_);const w=new pn(30,1,.1,20),y=new $t(96,96,{samples:4});vo={scene:g,cam:w,rt:y,buf:new Uint8Array(9216*4)}}const{scene:t,cam:n,rt:i,buf:r}=vo,a=Al(e),o=Ge(e);["axe","pickaxe","sword","greatsword","dagger","knife","hammer","rod","harpoon","net","bow","arrows"].includes(o.shape)?a.rotation.z=-.75:["fish","logs","bar","meat","bread","paper","hide"].includes(o.shape)?a.rotation.set(.5,-.5,0):a.rotation.set(.3,-.4,0),t.add(a);const l=new wi().setFromObject(a),c=l.getSize(new C).length(),h=l.getCenter(new C);n.position.set(h.x,h.y,h.z+c*1.9),n.lookAt(h);const d=s.getRenderTarget(),f=s.toneMapping;s.toneMapping=Xn,s.setRenderTarget(i),s.setClearColor(0,0),s.clear(),s.render(t,n),s.readRenderTargetPixels(i,0,0,96,96,r),s.setRenderTarget(d),s.toneMapping=f,t.remove(a);const u=document.createElement("canvas");u.width=u.height=96;const p=u.getContext("2d"),v=p.createImageData(96,96);for(let g=0;g<96;g++)for(let _=0;_<96;_++){const w=((95-g)*96+_)*4,y=(g*96+_)*4;for(let E=0;E<3;E++)v.data[y+E]=Math.round(255*Math.pow(r[w+E]/255,1/2.2));v.data[y+3]=r[w+3]}p.putImageData(v,0,0);const m=u.toDataURL();return xo.set(e,m),m}const yi={pine:{type:"tree",name:"Pine",skill:"woodcutting",lvl:1,xp:25,item:"pine_logs",deplete:.25,respawn:12,geo:"pine",size:9,tint:16777215},oak:{type:"tree",name:"Oak",skill:"woodcutting",lvl:15,xp:38,item:"oak_logs",deplete:.12,respawn:20,geo:"oak",size:10,tint:16777215},willow:{type:"tree",name:"Willow",skill:"woodcutting",lvl:30,xp:68,item:"willow_logs",deplete:.1,respawn:25,geo:"willow",size:9,tint:15269840},maple:{type:"tree",name:"Maple",skill:"woodcutting",lvl:45,xp:100,item:"maple_logs",deplete:.08,respawn:35,geo:"oak",size:11,tint:16751200},ironwood:{type:"tree",name:"Ironwood",skill:"woodcutting",lvl:60,xp:175,item:"ironwood_logs",deplete:.06,respawn:60,geo:"dead",size:10,tint:9079440},emberbark:{type:"tree",name:"Emberbark",skill:"woodcutting",lvl:75,xp:250,item:"emberbark_logs",deplete:.05,respawn:90,geo:"dead",size:11,tint:16738874,glow:.6},copper:{type:"rock",name:"Copper rock",skill:"mining",lvl:1,xp:18,item:"copper_ore",deplete:1,respawn:4,fleck:12611642},tin:{type:"rock",name:"Tin rock",skill:"mining",lvl:1,xp:18,item:"tin_ore",deplete:1,respawn:4,fleck:12105904},iron:{type:"rock",name:"Iron rock",skill:"mining",lvl:15,xp:35,item:"iron_ore",deplete:1,respawn:8,fleck:9062970},coal:{type:"rock",name:"Coal rock",skill:"mining",lvl:30,xp:50,item:"coal_ore",deplete:1,respawn:25,fleck:1710618},silver:{type:"rock",name:"Silver rock",skill:"mining",lvl:40,xp:55,item:"silver_ore",deplete:1,respawn:60,fleck:14738664},gold:{type:"rock",name:"Gold rock",skill:"mining",lvl:50,xp:65,item:"gold_ore",deplete:1,respawn:60,fleck:15779904},duskite:{type:"rock",name:"Duskite rock",skill:"mining",lvl:55,xp:80,item:"duskite_ore",deplete:1,respawn:120,fleck:4874160},emberite:{type:"rock",name:"Emberite rock",skill:"mining",lvl:70,xp:95,item:"emberite_ore",deplete:1,respawn:240,fleck:14703146,glow:.8},starmetal:{type:"rock",name:"Fallen star",skill:"mining",lvl:85,xp:125,item:"starmetal_ore",deplete:1,respawn:600,fleck:16773296,glow:1},gem_rock:{type:"rock",name:"Gem rock",skill:"mining",lvl:40,xp:65,item:"gems",deplete:1,respawn:90,fleck:10504880},fish_net:{type:"fish",name:"Fishing spot",skill:"fishing",tool:"net",catches:["minnow"],action:"Net"},fish_rod:{type:"fish",name:"Fishing spot",skill:"fishing",tool:"rod",bait:"bait",catches:["perch","trout"],action:"Bait"},fish_trout:{type:"fish",name:"Fishing spot",skill:"fishing",tool:"rod",bait:"bait",catches:["perch","trout"],action:"Bait"},fish_salmon:{type:"fish",name:"Fishing spot",skill:"fishing",tool:"rod",bait:"feathers",catches:["salmon"],action:"Lure"},fish_sea:{type:"fish",name:"Fishing spot",skill:"fishing",tool:"harpoon",catches:["cod"],action:"Harpoon"},fish_deep:{type:"fish",name:"Fishing spot",skill:"fishing",tool:"harpoon",catches:["cod","marlin"],action:"Harpoon"},fish_eel:{type:"fish",name:"Fishing spot",skill:"fishing",tool:"rod",bait:"bait",catches:["eel"],action:"Bait"},fish_lava:{type:"fish",name:"Lava spot",skill:"fishing",tool:"harpoon",catches:["cinderfin"],action:"Harpoon"},berry:{type:"pick",name:"Berry bush",item:"berries",respawn:30,picks:3},flax:{type:"pick",name:"Flax",item:"flax",respawn:15,picks:1},wheat:{type:"pick",name:"Wheat",item:"flour",respawn:20,picks:1,verb:"Harvest"},herb:{type:"pick",name:"Mountain herbs",item:"herbs",respawn:40,picks:1},bog_lily:{type:"pick",name:"Bog lily",item:"bog_lily",respawn:40,picks:1},furnace:{type:"station",name:"Furnace",action:"Smelt"},anvil:{type:"station",name:"Anvil",action:"Smith"},campfire:{type:"station",name:"Campfire",action:"Cook"},range:{type:"station",name:"Cooking range",action:"Cook"},spinning_wheel:{type:"station",name:"Spinning wheel",action:"Spin"},tanner:{type:"station",name:"Tanning rack",action:"Tan"},meteor:{type:"station",name:"Meteor crater",action:"Search"}},P_={},L_=s=>P_[s]||={pine:()=>wd(3),oak:bl,willow:El,dead:Tl}[s]();function Qh(s){const e=yi[s],t=new Qe;if(e.type==="tree"){const n=new ut(L_(e.geo),e.tint===16777215?wl():Td(new wn({vertexColors:!0,flatShading:!0,roughness:.85,color:e.tint,emissive:e.glow?5904904:0,emissiveIntensity:e.glow||0})));n.scale.setScalar(e.size),n.castShadow=!0,n.receiveShadow=!0,t.add(n);const i=new ut(new Ye(.35,.45,.5,7),Wn(5915440));i.position.y=.25,i.visible=!1,i.castShadow=!0,t.add(i),t.userData.full=n,t.userData.empty=i}else if(e.type==="rock"){const n=new ut(new gs(1.1,0),Wn(7235682));n.scale.set(1.3,.8,1.1),n.position.y=.5,n.castShadow=!0,n.receiveShadow=!0;const i=new Qe;for(let r=0;r<7;r++){const a=new ut(new ds(.22),Wn(e.fleck,{metal:.3,rough:.35,emissive:e.glow||0})),o=r*2.4,l=.4+r%3*.25;a.position.set(Math.cos(o)*1.05,l,Math.sin(o)*.9),a.rotation.set(o,o*.7,0),i.add(a)}t.add(n,i),t.userData.full=i,t.userData.empty=null}else if(e.type==="fish"){const n=new Aa({color:e.tool==="harpoon"&&s==="fish_lava"?16752704:15267060,transparent:!0,opacity:.5,depthWrite:!1}),i=[];for(let r=0;r<3;r++){const a=new ut(new Ra(.6,.75,24),n.clone());a.rotation.x=-Math.PI/2,a.position.y=.05,a.layers.set(1),t.add(a),i.push(a)}t.userData.rings=i}else if(e.type==="pick"){const n={berry:3824170,flax:5929530,wheat:13150272,herb:4880954,bog_lily:3824186}[s],i=new ut(Xs(n),wl());if(i.scale.setScalar(s==="berry"?2:1.2),i.castShadow=!0,t.add(i),s==="berry"||s==="bog_lily"){const r=new Qe;for(let a=0;a<6;a++){const o=new ut(new An(s==="berry"?.09:.14,5,4),Wn(s==="berry"?12593722:15790328));o.position.set(Math.cos(a*1.1)*.6,.6+a%2*.3,Math.sin(a*1.1)*.6),r.add(o)}t.add(r),t.userData.full=r}else t.userData.full=i}else e.type==="station"&&t.add(D_(s));return t}function D_(s){const e=new Qe,t=(n,i,r,a)=>{const o=new ut(n,Wn(i,a));return o.position.set(...r),o.castShadow=!0,o.receiveShadow=!0,e.add(o),o};if(s==="furnace"){t(new oe(2.4,2.2,2.2),6971994,[0,1.1,0]),t(new oe(1.2,1.2,.1),1708560,[0,.9,1.11]),t(new oe(.9,.7,.12),16742954,[0,.7,1.12],{emissive:2.5}),t(new Ye(.4,.5,2,6),5919306,[0,3,-.4]);const n=new lr(16747066,6,9,2);n.position.set(0,.9,1.6),e.add(n)}else if(s==="anvil")t(new oe(.6,.6,.5),4864554,[0,.3,0]),t(new oe(1.1,.3,.45),3815998,[0,.75,0],{metal:.7,rough:.4}),t(new rn(.2,.45,4),3815998,[.72,.75,0],{metal:.7,rough:.4}).rotation.z=-Math.PI/2;else if(s==="campfire"||s==="range"){for(let r=0;r<8;r++){const a=r/8*Math.PI*2;t(new gs(.22,0),6972512,[Math.cos(a)*.7,.12,Math.sin(a)*.7])}for(let r=0;r<4;r++)t(new Ye(.08,.08,1,5),5913122,[0,.25,0]).rotation.set(Math.PI/2-.5,r*Math.PI/2,0);const n=t(new rn(.35,.9,6),16752704,[0,.6,0],{emissive:3});e.userData.flame=n;const i=new lr(16747066,8,12,2);i.position.set(0,1.2,0),e.add(i),e.userData.light=i}else s==="spinning_wheel"?(t(new oe(1.2,.15,.4),6965802,[0,.5,0]),t(new Bn(.5,.05,5,16),6965802,[.2,1.05,0])):s==="tanner"?(t(new oe(.1,1.8,.1),5913122,[-.8,.9,0]),t(new oe(.1,1.8,.1),5913122,[.8,.9,0]),t(new oe(1.5,1.2,.05),10516554,[0,1,0])):s==="meteor"&&(t(new Bn(2.4,.7,5,10),3814448,[0,.1,0]).rotation.x=-Math.PI/2,t(new gs(.9,0),16773296,[0,.4,0],{emissive:1.2}));return e}const I_=28,N_=["head","weapon","body","shield","legs","hands","feet","ring","ammo"],_o="lakebound-save-v1";function Mo(s="Wanderer"){const e={};for(const n of ki)e[n.id]=0;e.hitpoints=oa(10);const t=Array(I_).fill(null);return[["bronze_axe",1],["net",1],["tinderbox",1],["bread",2],["coins",25]].forEach(([n,i],r)=>t[r]={id:n,n:i}),{v:1,name:s,look:null,skills:e,inv:t,equip:{},bank:{},hp:10,pos:{...c_},run:!0,style:"attack",quests:{},kills:{},flags:{},playSeconds:0,created:Date.now()}}class Sa{constructor(e,t){this.d=e,this.events=t}static load(e){try{const t=localStorage.getItem(_o);if(t){const n=JSON.parse(t),i=Mo();for(const r of Object.keys(i))n[r]===void 0&&(n[r]=i[r]);for(const r of ki)n.skills[r.id]===void 0&&(n.skills[r.id]=0);return new Sa(n,e)}}catch(t){console.warn("save unreadable",t)}return new Sa(Mo(),e)}save(){this.d.savedAt=Date.now(),localStorage.setItem(_o,JSON.stringify(this.d))}reset(){localStorage.removeItem(_o),this.d=Mo()}level(e){return yl(this.d.skills[e])}levels(){const e={};for(const t of ki)e[t.id]=this.level(t.id);return e}get combat(){return l_(this.levels())}get maxHp(){return this.level("hitpoints")}get totalLevel(){return ki.reduce((e,t)=>e+this.level(t.id),0)}addXp(e,t){const n=this.level(e);this.d.skills[e]=Math.min(2e8,this.d.skills[e]+Math.round(t));const i=this.level(e);this.events.emit("xp",{skill:e,amt:Math.round(t)}),i>n&&(e==="hitpoints"&&(this.d.hp+=i-n),this.events.emit("levelup",{skill:e,level:i}))}count(e){let t=0;for(const n of this.d.inv)n&&n.id===e&&(t+=n.n);return t}has(e,t=1){return this.count(e)>=t}freeSlots(){return this.d.inv.filter(e=>!e).length}canAdd(e,t=1){return Ge(e).stack?this.d.inv.some(i=>i&&i.id===e)||this.freeSlots()>0:this.freeSlots()>=t}add(e,t=1){const n=Ge(e);if(!n)return 0;if(n.stack){const r=this.d.inv.find(o=>o&&o.id===e);if(r)return r.n+=t,this.events.emit("inv"),t;const a=this.d.inv.indexOf(null);return a<0?0:(this.d.inv[a]={id:e,n:t},this.events.emit("inv"),t)}let i=0;for(let r=0;r<t;r++){const a=this.d.inv.indexOf(null);if(a<0)break;this.d.inv[a]={id:e,n:1},i++}return this.events.emit("inv"),i}remove(e,t=1){let n=t;for(let i=this.d.inv.length-1;i>=0&&n>0;i--){const r=this.d.inv[i];if(!r||r.id!==e)continue;const a=Math.min(n,r.n);r.n-=a,n-=a,r.n<=0&&(this.d.inv[i]=null)}return this.events.emit("inv"),t-n}removeSlot(e,t=1){const n=this.d.inv[e];n&&(n.n-=t,n.n<=0&&(this.d.inv[e]=null),this.events.emit("inv"))}meetsReq(e){const t=Ge(e).req||{};for(const[n,i]of Object.entries(t))if(this.level(n)<i)return[n,i];return null}equipSlot(e){const t=this.d.inv[e];if(!t)return"Nothing there.";const n=Ge(t.id);if(!n.equip)return"You can't wear that.";const i=this.meetsReq(t.id);if(i)return`You need level ${i[1]} ${ys(i[0])} to use that.`;const r=n.equip.slot,a=[];if(r==="shield"&&this.d.equip.weapon&&Ge(this.d.equip.weapon.id).equip.twoHanded&&a.push("weapon"),r==="weapon"&&n.equip.twoHanded&&this.d.equip.shield&&a.push("shield"),this.d.equip[r]&&a.push(r),a.length>1&&this.freeSlots()<a.length-1)return"Not enough room in your pack.";this.d.inv[e]=null;for(const o of a){const l=this.d.equip[o];delete this.d.equip[o],this.add(l.id,l.n)}return this.d.equip[r]={id:t.id,n:t.n},this.events.emit("inv"),this.events.emit("equip"),null}unequip(e){const t=this.d.equip[e];if(t)return this.canAdd(t.id,1)?(delete this.d.equip[e],this.add(t.id,t.n),this.events.emit("equip"),null):"Not enough room in your pack."}bonuses(){const e={atk:0,str:0,def:0,rng:0};for(const t of Object.values(this.d.equip)){const n=Ge(t.id).equip||{};e.atk+=n.atk||0,e.str+=n.str||0,e.def+=n.def||0,e.rng+=n.rng||0}return e}toolPower(e){let t=0;const n=i=>{const r=Ge(i)?.tool;r&&r[e]&&!this.meetsReq(i)&&(t=Math.max(t,r[e]))};for(const i of this.d.inv)i&&n(i.id);return this.d.equip.weapon&&n(this.d.equip.weapon.id),t}hasTool(e){return this.has(e)||this.d.equip.weapon?.id===e}deposit(e,t=!1){const n=this.d.inv[e];if(!n)return;const i=t?this.count(n.id):n.n;this.remove(n.id,i),this.d.bank[n.id]=(this.d.bank[n.id]||0)+i,this.events.emit("bank")}depositAll(){for(let e=0;e<this.d.inv.length;e++)this.d.inv[e]&&this.deposit(e,!0)}withdraw(e,t=1){const n=this.d.bank[e]||0;return t=Math.min(t,n),Ge(e).stack?this.canAdd(e)||(t=0):t=Math.min(t,this.freeSlots()),t<=0?"Your pack is full.":(this.add(e,t),this.d.bank[e]=n-t,this.d.bank[e]||delete this.d.bank[e],this.events.emit("bank"),null)}}function ys(s){return s&&s[0].toUpperCase()+s.slice(1)}class k_{constructor(){this.h={}}on(e,t){return(this.h[e]||=[]).push(t),()=>this.h[e]=this.h[e].filter(n=>n!==t)}emit(e,t){for(const n of this.h[e]||[])n(t)}}const yo=(s,e,t=1)=>Math.min(.92,.28+(s-e)*.012+t*.06);function Rl(s){const e=xa.map(t=>({id:t.id+"_bar",lvl:t.lvl,xp:t.xp,needs:t.needs,skill:"smithing"}));for(const t of ur)e.push({id:t.id+"_ring",lvl:t.lvl,xp:t.xp*1.5,needs:{gold_bar:1,[t.id]:1},skill:"crafting"});return e}const U_=[["dagger",1,0],["axe",1,1],["arrowheads",1,3,15],["pickaxe",2,4],["sword",2,6],["helm",2,8],["shield",3,11],["legs",3,14],["greatsword",3,16],["body",5,18]];function Ed(){const s=[];for(const e of qn)for(const[t,n,i,r]of U_){const a=`${e.id}_${t}`;if(!Ge(a))continue;const o=Math.min(100,(xa.find(l=>l.id===e.id)?.lvl||e.lvl)+i);s.push({id:a,qty:r||1,lvl:o,xp:(12+(xa.find(l=>l.id===e.id)?.lvl||e.lvl)*.9)*n,needs:{[`${e.id}_bar`]:n},skill:"smithing",tool:"hammer"})}return s}function Cl(s,e){const t=[];if(e==="knife"){t.push({id:"arrow_shafts",qty:15,lvl:1,xp:5,needs:{pine_logs:1},skill:"crafting"});for(const n of dd)t.push({id:n.id+"_bow",lvl:n.lvl,xp:25+n.lvl*2,needs:{[n.logs]:1,bowstring:1},skill:"crafting"})}if(e==="needle")for(const n of hd)for(const[i,,,r,a]of ud){const o={[n.mat]:r,thread:1};n.extra&&(o[n.extra]=1),t.push({id:`${n.id}_${i}`,lvl:n.lvl+a,xp:Math.round((14+n.lvl*1.6)*r),needs:o,skill:"crafting"})}if(e==="chisel")for(const n of ur)t.push({id:n.id,lvl:n.lvl,xp:n.xp,needs:{["uncut_"+n.id]:1},skill:"crafting"});if(e==="arrows")for(const n of qn.slice(0,5))t.push({id:n.id+"_arrows",qty:15,lvl:n.lvl,xp:15+n.lvl,needs:{arrow_shafts:15,feathers:15,[n.id+"_arrowheads"]:15},skill:"crafting"});return t}function F_(s){const e=[];for(const t of hr)s.has("raw_"+t.id)&&e.push({id:t.id,lvl:t.cookLvl,xp:t.cookXp,needs:{["raw_"+t.id]:1},skill:"cooking",burn:!0});return s.has("raw_meat")&&e.push({id:"meat",lvl:1,xp:30,needs:{raw_meat:1},skill:"cooking",burn:!0}),s.has("flour")&&s.has("water_jug")&&e.push({id:"bread",lvl:1,xp:40,needs:{flour:1,water_jug:1},gives:{jug:1},skill:"cooking"}),s.has("flour")&&s.has("berries",3)&&e.push({id:"berry_pie",lvl:20,xp:80,needs:{flour:1,berries:3},skill:"cooking"}),e}function la(s,e){return s.level(e.skill)<e.lvl||e.tool&&!s.hasTool(e.tool)?!1:Object.entries(e.needs).every(([t,n])=>s.has(t,n))}function Jr(s,e,t){const n=s.player,i=a=>s.ui.message(a),r=e.def;if(e.kind==="node"&&r.type==="tree"){const a=n.toolPower("wc");return a?n.level("woodcutting")<r.lvl?i(`You need Woodcutting level ${r.lvl} to chop a ${r.name.toLowerCase()}.`):e.depleted?i("There is only a stump left."):(i("You swing your axe at the tree."),{anim:"chop",every:4,tick(){return e.depleted?"stop":n.canAdd(r.item)?Math.random()<yo(n.level("woodcutting"),r.lvl,a)&&(n.add(r.item),n.addXp("woodcutting",r.xp),s.quests.onGather(r.item),i(`You get some ${Ge(r.item).name.toLowerCase()}.`),s.sfx?.("chop"),Math.random()<r.deplete)?(s.entities.deplete(e),"stop"):"continue":(i("Your pack is full."),"stop")}}):i("You need an axe to chop this tree.")}if(e.kind==="node"&&r.type==="rock"){const a=n.toolPower("mine");return a?n.level("mining")<r.lvl?i(`You need Mining level ${r.lvl} to mine this rock.`):e.depleted?i("There is no ore left in this rock right now."):(i("You swing your pickaxe at the rock."),{anim:"mine",every:4,tick(){if(e.depleted)return"stop";if(n.freeSlots()===0)return i("Your pack is full."),"stop";if(Math.random()<yo(n.level("mining"),r.lvl,a)){let o=r.item;if(o==="gems"){const l=ur.filter(c=>Math.random()<.6||c===ur[0]);o="uncut_"+l[Math.floor(Math.random()*l.length)].id}return n.add(o),n.addXp("mining",r.xp),i(`You mine some ${Ge(o).name.toLowerCase()}.`),s.entities.deplete(e),"stop"}return"continue"}}):i("You need a pickaxe to mine this rock.")}if(e.kind==="node"&&r.type==="fish"){if(!n.hasTool(r.tool))return i(`You need a ${Ge(r.tool).name.toLowerCase()} to fish here.`);const a=hr.filter(l=>r.catches.includes(l.id)),o=Math.min(...a.map(l=>l.lvl));return n.level("fishing")<o?i(`You need Fishing level ${o} to fish here.`):r.bait&&!n.has(r.bait)?i(`You have no ${Ge(r.bait).name.toLowerCase()} to use as bait.`):(i(r.tool==="net"?"You cast out your net.":"You cast out your line."),{anim:"fish",every:5,tick(){if(!n.canAdd("raw_minnow"))return i("Your pack is full."),"stop";if(r.bait&&!n.has(r.bait))return i("You have run out of bait."),"stop";const l=a.filter(c=>n.level("fishing")>=c.lvl).sort((c,h)=>h.lvl-c.lvl);for(const c of l)if(Math.random()<yo(n.level("fishing"),c.lvl)*.75){r.bait&&n.remove(r.bait,1),n.add("raw_"+c.id),n.addXp("fishing",c.xp),s.quests.onGather("raw_"+c.id),i(`You catch ${c.id==="minnow"?"some minnows":"a "+c.name.toLowerCase()}.`);break}return"continue"}})}if(e.kind==="node"&&r.type==="pick")return e.depleted?i("Nothing left to pick right now."):{anim:"cook",every:2,tick(){return n.canAdd(r.item)?(n.add(r.item),s.quests.onGather(r.item),i(`You pick some ${Ge(r.item).name.toLowerCase()}.`),e.picks--,e.picks<=0?(s.entities.deplete(e),"stop"):"continue"):(i("Your pack is full."),"stop")}};if(t?.recipe){const a=t.recipe;let o=t.count||1;return{anim:a.skill==="cooking"?"cook":a.skill==="smithing"?"chop":"cook",every:a.skill==="smithing"?5:4,tick(){if(o<=0)return"stop";if(!la(n,a))return n.level(a.skill)<a.lvl&&i(`You need ${ys(a.skill)} level ${a.lvl}.`),"stop";for(const[c,h]of Object.entries(a.needs))n.remove(c,h);for(const[c,h]of Object.entries(a.gives||{}))n.add(c,h);if(o--,a.burn){const c=Math.max(0,.38-(n.level("cooking")-a.lvl)*.03)*(e?.res==="range"?.7:1);if(Math.random()<c)return n.add("burnt_fish"),i("You accidentally burn it."),o>0?"continue":"stop"}if(a.id==="iron_bar"&&Math.random()<Math.max(0,.35-n.level("smithing")*.01))return n.addXp("smithing",1),i("The iron is too impure and crumbles."),o>0?"continue":"stop";n.add(a.id,a.qty||1),n.addXp(a.skill,a.xp),s.quests.onGather(a.id);const l=a.skill==="cooking"?"cook":a.id.endsWith("_bar")?"smelt":"make";return i(`You ${l} ${(a.qty||1)>1?a.qty+" ":Ge(a.id).stack||/s$/.test(Ge(a.id).name)?"":"a "}${Ge(a.id).name.toLowerCase()}.`),o>0?"continue":"stop"}}}return null}function So(s,e){const t=Math.min(.95,Math.max(.1,.55+(s.atk-e.def)*.012+(s.atkB-e.defB)*.006));if(Math.random()>t)return 0;const n=Math.max(1,Math.floor(1+(s.str+s.strB*.8)/5.5));return 1+Math.floor(Math.random()*n)}function bo(s){const e=cc[s];return{atk:e.atk,str:e.str,def:e.def,atkB:e.level*.5,strB:e.level*.35,defB:e.level*.6}}const O_=(s,e,t)=>{const n=new Set;for(const i of s)if(i[e]===t){const r=dc(i.x,i.z);r&&n.add(r.name)}return[...n].join(", ")},wo=s=>{const e=new Set;for(const t of md)if(s(yi[t.kind]||{},t.kind)){const n=dc(t.x,t.z);n&&e.add(n.name)}return[...e].join(", ")},jh=s=>{const e=[];for(const t of Object.values(Ge.all()))t.req?.[s]&&t.equip&&e.push({lvl:t.req[s],id:t.id,text:`Wear ${t.name.toLowerCase()}`});return e},z_={attack:"Fight monsters with Accurate style. Higher Attack lets you hit more often and wield stronger weapons.",strength:"Fight with Aggressive style. Higher Strength raises your biggest hit.",defence:"Fight with Defensive style. Higher Defence makes you harder to hit and lets you wear heavier armour.",hitpoints:"Rises by itself with every hit you land in any fight. Each level is one more point of health.",archery:"Equip a bow and arrows, then attack from range. Better bows need higher Archery.",woodcutting:"Tap a tree with an axe in your pack. Better trees give more XP but need higher levels and fall slower.",firemaking:"Use a tinderbox on logs in your pack. Better logs burn hotter and give more XP.",fishing:"Tap a fishing spot with the right gear: a net, a rod with bait or feathers, or a harpoon.",cooking:"Use raw food on a campfire or range. You burn less as your level rises.",mining:"Tap a rock with a pickaxe in your pack. Rarer rocks take longer to come back.",smithing:"Smelt ore into bars at a furnace, then hammer bars into gear at an anvil.",crafting:"Use a needle, knife or chisel on materials to make armour, bows, arrows and jewellery."};function B_(s){let e=[];const t=(i,r,a,o,l)=>e.push({lvl:i,id:r,text:a,xp:o,at:l});if(s==="woodcutting"){for(const[i,r]of Object.entries(yi))r.type==="tree"&&t(r.lvl,r.item,`Chop ${r.name.toLowerCase()} trees`,r.xp,wo((a,o)=>o===i));for(const i of qn)t(i.lvl,i.id+"_axe",`Use a ${i.name.toLowerCase()} axe (chops faster)`)}else if(s==="mining"){for(const[i,r]of Object.entries(yi))r.type==="rock"&&t(r.lvl,r.item==="gems"?"uncut_jade":r.item,`Mine ${r.name.toLowerCase()}`,r.xp,wo((a,o)=>o===i));for(const i of qn)t(i.lvl,i.id+"_pickaxe",`Use a ${i.name.toLowerCase()} pickaxe`)}else if(s==="fishing")for(const i of hr)t(i.lvl,"raw_"+i.id,`Catch ${i.name.toLowerCase()} (${i.tool})`,i.xp,wo(r=>r.catches?.includes(i.id)));else if(s==="cooking"){t(1,"meat","Cook meat",30),t(1,"bread","Bake bread",40),t(20,"berry_pie","Bake berry pie",80);for(const i of hr)t(i.cookLvl,i.id,`Cook ${i.name.toLowerCase()} (heals ${i.heal})`,i.cookXp)}else if(s==="firemaking")for(const i of lc)t(i.lvl,i.id,`Light ${i.name.toLowerCase()}`,i.fire);else if(s==="smithing"){for(const i of Rl())i.skill==="smithing"&&t(i.lvl,i.id,`Smelt ${Ge(i.id).name.toLowerCase()}`,i.xp);for(const i of Ed())t(i.lvl,i.id,`Smith ${Ge(i.id).name.toLowerCase()}`,Math.round(i.xp))}else if(s==="crafting"){for(const i of["needle","knife","chisel","arrows"])for(const r of Cl(null,i))t(r.lvl,r.id,`Make ${Ge(r.id).name.toLowerCase()}`,Math.round(r.xp));for(const i of Rl())i.skill==="crafting"&&t(i.lvl,i.id,`Make ${Ge(i.id).name.toLowerCase()}`,Math.round(i.xp))}else s==="archery"?e=jh("archery"):(s==="attack"||s==="strength"||s==="defence")&&(e=jh(s));if(["attack","strength","defence","hitpoints","archery"].includes(s))for(const[i,r]of Object.entries(cc))t(Math.max(1,Math.round(r.level*.8)),null,`Fight ${r.name.toLowerCase()} (level ${r.level}${r.boss?", boss":""})`,null,O_(gd,"m",i));const n=new Set;return e.filter(i=>{const r=i.lvl+i.text;return n.has(r)?!1:(n.add(r),!0)}).sort((i,r)=>i.lvl-r.lvl)}const eu=["Easy","Medium","Hard","Very hard","Legendary"],zn=[{id:"first_light",name:"First Light",diff:0,start:"ada",region:"Mirrormere",steps:[{npc:"ada",say:["You look like you could use a fire. Everyone could.","Chop me three pine logs. The pines by the shore will do."],hint:"Talk to Ada at the south shore camp."},{npc:"ada",need:{pine_logs:3},say:["That will keep us warm tonight. Keep the axe, you earned it."],hint:"Bring Ada 3 pine logs."}],reward:{xp:{woodcutting:150,firemaking:100},coins:50}},{id:"hesters_supper",name:"Hester's Supper",diff:0,start:"hester",region:"Mirrormere",steps:[{npc:"hester",say:["The inn is full and my pot is empty.","Net me some minnows, cook five, and bring them here."],hint:"Talk to Hester at the Still Water Inn."},{npc:"hester",need:{minnow:5},say:["Perfect, not a single one burnt. Well, maybe one."],hint:"Bring Hester 5 cooked minnows."}],reward:{xp:{cooking:300,fishing:150},items:{rod:1,bait:30}}},{id:"lost_ring",name:"The Lost Ring",diff:0,start:"pell",region:"Mirrormere",steps:[{npc:"pell",say:["My wife's ring slipped off my finger on the west shore.","A toad hopped off with it, I swear it did. Find that toad."],hint:"Talk to Old Pell on the village dock."},{drop:"toad",item:"lost_ring",chance:.4,hint:"Defeat marsh toads on the west shore until one gives back the ring."},{npc:"pell",need:{lost_ring:1},say:["That is it! Mara will never know. Thank you, friend."],hint:"Return the ring to Old Pell."}],reward:{xp:{attack:200,fishing:100},coins:120}},{id:"wrens_apprentice",name:"Wren's Apprentice",diff:0,start:"wren",region:"Mirrormere",steps:[{npc:"wren",say:["Want to learn the anvil? Mine two copper and two tin from the rocks west of the lake."],give:{bronze_pickaxe:1},hint:"Talk to Wren at the Brookhollow smithy."},{npc:"wren",need:{copper_ore:2,tin_ore:2},keep:!0,say:["Good ore. Now smelt two bronze bars at my furnace, then make a dagger on the anvil."],give:{hammer:1},hint:"Bring Wren 2 copper ore and 2 tin ore."},{npc:"wren",need:{bronze_dagger:1},keep:!0,say:["Not bad for a first try. Keep it."],hint:"Smith a bronze dagger and show it to Wren."}],reward:{xp:{mining:250,smithing:300},coins:80}},{id:"boar_trouble",name:"Boar Trouble",diff:0,start:"bram",region:"Mirrormere",steps:[{npc:"bram",say:["Boars keep tearing up the east woods. Drive off five of them."],hint:"Talk to Bram north of Brookhollow."},{kill:"boar",n:5,hint:"Defeat 5 wild boars in the east woods."},{npc:"bram",say:["Quiet at last. Take this, I made it for a lad who never came back for it."],hint:"Tell Bram the woods are clear."}],reward:{xp:{attack:300,strength:300},items:{iron_axe:1}}},{id:"silent_bell",name:"The Silent Bell",diff:1,start:"maren",region:"Mirrormere",req:{quests:["first_light"]},steps:[{npc:"maren",say:["Our chapel bell has been silent since the storm.","The clapper was carried off by the floodwater. Look below the falls."],hint:"Talk to Elder Maren in Brookhollow."},{reach:{x:-20,z:-175,r:30},say:["Half buried in the gravel below the falls, you find the bell clapper."],give:{chapel_bell:1},hint:"Search the pool below the waterfall."},{npc:"maren",need:{chapel_bell:1},say:["Listen to that. Brookhollow can hear itself again."],hint:"Bring the clapper to Elder Maren."}],reward:{xp:{defence:400,hitpoints:200},coins:250}},{id:"seeds_for_harlow",name:"Seeds for Harlow",diff:0,start:"maren",region:"Harlow Fields",req:{quests:["silent_bell"]},steps:[{npc:"maren",say:["Harlow lost its seed to the frost. Take our spare bag to Farmer Nell.","Follow the east road out of the valley."],give:{seed_bag:1},hint:"Talk to Elder Maren."},{npc:"nell",need:{seed_bag:1},say:["Brookhollow seed! Tell Maren the first loaf is hers."],hint:"Bring the seeds to Farmer Nell by the Harlow mill."}],reward:{xp:{crafting:300},coins:300}},{id:"stuck_mill",name:"The Stuck Mill",diff:1,start:"nell",region:"Harlow Fields",req:{quests:["seeds_for_harlow"],skills:{smithing:15}},steps:[{npc:"nell",say:["The mill cog cracked. Wren in Brookhollow made the last one."],hint:"Talk to Farmer Nell."},{npc:"wren",need:{iron_bar:2},say:["A brass cog? I can cast one if you bring the iron for the frame."],give:{cog:1},hint:"Bring Wren 2 iron bars."},{npc:"nell",need:{cog:1},say:["She turns! You will never pay for flour in Harlow again. Well, almost never."],hint:"Bring the cog to Farmer Nell."}],reward:{xp:{smithing:1200,crafting:400},items:{flour:10}}},{id:"scarecrow",name:"Scarecrow Season",diff:0,start:"nell",region:"Harlow Fields",steps:[{npc:"nell",say:["Crows ate half my wheat. Bring me five flax for stuffing and two loaves for bait."],hint:"Talk to Farmer Nell."},{npc:"nell",need:{flax:5,bread:2},say:["He will scare them silly. Here, have this old hat. It never suited him."],give:{scarecrow_hat:1},hint:"Bring Nell 5 flax and 2 bread."}],reward:{xp:{crafting:250},coins:150}},{id:"road_bandits",name:"Bandits on the Road",diff:1,start:"captain_roe",region:"Harlow Fields",req:{skills:{attack:15}},steps:[{npc:"captain_roe",say:["Bandits stop every cart between here and Brookhollow.","Thin them out. Six should send a message."],hint:"Talk to Captain Roe in Harlow."},{kill:"bandit",n:6,hint:"Defeat 6 road bandits along the east road."},{npc:"captain_roe",say:["The carts are moving again. The town owes you."],hint:"Report to Captain Roe."}],reward:{xp:{attack:1500,strength:1500,defence:1e3},items:{iron_body:1},coins:400}},{id:"garrison_bread",name:"Bread for the Garrison",diff:0,start:"lise",region:"Harlow Fields",steps:[{npc:"lise",say:["The guards eat more than the horses. Ten loaves, please, and quickly.","You can bake bread at a range with flour and a jug of water."],hint:"Talk to Lise at the market stall."},{npc:"lise",need:{bread:10},say:["Warm and soft. You have a baker's hands."],hint:"Bring Lise 10 bread."}],reward:{xp:{cooking:900},coins:300}},{id:"leatherworks",name:"Leatherworks",diff:1,start:"dorran",region:"Harlow Fields",steps:[{npc:"dorran",say:["My leatherworker quit. Show me you can do the job.","Tan three hides at the rack by the market and sew a pair of gloves."],hint:"Talk to Dorran at Harlow Arms."},{npc:"dorran",need:{leather:2,leather_gloves:1},say:["Clean stitching. You are hired. Well, paid, anyway."],hint:"Bring Dorran 2 leather and leather gloves."}],reward:{xp:{crafting:1100},coins:500,items:{leather_boots:1}}},{id:"harbor_letter",name:"A Letter to the Harbor",diff:1,start:"captain_roe",region:"Saltreach Coast",req:{quests:["road_bandits"]},steps:[{npc:"captain_roe",say:["Carry this to Harbormaster Vane in Gullport. Do not open it."],give:{letter:1},hint:"Talk to Captain Roe."},{npc:"harbormaster",need:{letter:1},say:["Roe wants ships for the garrison? He will have them."],hint:"Take the letter south to Gullport."}],reward:{xp:{hitpoints:800},coins:600}},{id:"keepers_light",name:"The Keeper's Light",diff:1,start:"keeper_ash",region:"Saltreach Coast",req:{skills:{woodcutting:30}},steps:[{npc:"keeper_ash",say:["A storm is coming and my woodpile is wet. Ten willow logs will see me through."],hint:"Talk to Keeper Lund at the lighthouse."},{npc:"keeper_ash",need:{willow_logs:10},say:["The light will burn all night. Ships will see home."],hint:"Bring Keeper Lund 10 willow logs."}],reward:{xp:{woodcutting:3e3,firemaking:3e3},coins:500}},{id:"pirate_log",name:"The Pirate's Logbook",diff:2,start:"harbormaster",region:"Saltreach Coast",req:{quests:["harbor_letter"],skills:{attack:30}},steps:[{npc:"harbormaster",say:["Pirates camp on the east beach. Their captain keeps a logbook of every raid.","Get it, and we can finally stop them."],hint:"Talk to the Harbormaster."},{drop:"pirate",item:"captain_log",chance:.25,hint:"Defeat pirates on the east beach until you find the logbook."},{npc:"harbormaster",need:{captain_log:1},say:["A map scrap was pressed between the pages. Old work. Keep it, it means more to you than me."],give:{map_piece_3:1},hint:"Bring the logbook to the Harbormaster."}],reward:{xp:{attack:4e3,strength:4e3},coins:1500}},{id:"deep_water",name:"Deep Water",diff:1,start:"maeve",region:"Saltreach Coast",req:{skills:{fishing:40}},steps:[{npc:"maeve",say:["A trader wants five cod by the next tide. My back says no."],hint:"Talk to Maeve at Nets and Hooks."},{npc:"maeve",need:{raw_cod:5},say:["Fat ones too. Here is your cut, and a better harpoon."],hint:"Bring Maeve 5 raw cod."}],reward:{xp:{fishing:5e3},coins:800}},{id:"mountain_breath",name:"Breath of the Mountain",diff:1,start:"ivo",region:"Cragholt Highlands",steps:[{npc:"ivo",say:["*cough* Sage Tamsin knows a cure ... she needs mountain herbs ... *cough*"],hint:"Talk to Ivo in Cragholt."},{npc:"sage_tamsin",say:["Ivo again? Bring me three bunches of mountain herbs from the eastern slope."],hint:"Talk to Sage Tamsin by the tower."},{npc:"sage_tamsin",need:{herbs:3},say:["Steep, stir, strain. Take this to him while it is warm."],give:{medicine:1},hint:"Bring Tamsin 3 mountain herbs."},{npc:"ivo",need:{medicine:1},say:["I can breathe! I can breathe and I can talk without coughing."],hint:"Give Ivo the medicine."}],reward:{xp:{hitpoints:2e3,crafting:1500},coins:700}},{id:"troll_toll",name:"Troll Toll",diff:2,start:"greta",region:"Cragholt Highlands",req:{skills:{attack:35,defence:30}},steps:[{npc:"greta",say:["A cave troll is charging my miners a toll. In teeth. Theirs.","Bring me one of his."],hint:"Talk to Foreman Greta."},{drop:"troll",item:"troll_tooth",chance:.3,hint:"Defeat cave trolls in the quarry until you pull a tooth."},{npc:"greta",need:{troll_tooth:1},say:["Hah! That will go over the door. The quarry is yours to mine."],hint:"Bring the tooth to Greta."}],reward:{xp:{attack:6e3,strength:6e3,defence:4e3},items:{steel_pickaxe:1}}},{id:"iron_quota",name:"The Iron Quota",diff:2,start:"greta",region:"Cragholt Highlands",req:{quests:["troll_toll"],skills:{mining:30}},steps:[{npc:"greta",say:["The forge in Harlow wants twenty iron ore and ten coal. We are short handed."],hint:"Talk to Greta."},{npc:"greta",need:{iron_ore:20,coal_ore:10},say:["That is a full cart. You mine like a Cragholter."],hint:"Bring Greta 20 iron ore and 10 coal."}],reward:{xp:{mining:12e3,smithing:4e3},coins:2500}},{id:"heart_of_stone",name:"Heart of Stone",diff:2,start:"sage_tamsin",region:"Cragholt Highlands",req:{quests:["mountain_breath"],skills:{attack:40,strength:40}},steps:[{npc:"sage_tamsin",say:["Stone golems carry a warm core where a heart should be.","I need one to study what wakes them."],hint:"Talk to Sage Tamsin."},{drop:"golem",item:"golem_core",chance:.25,hint:"Defeat stone golems east of Cragholt for a golem core."},{npc:"sage_tamsin",need:{golem_core:1},say:["Starlight. It is starlight, trapped in stone. Something fell here long ago."],hint:"Bring Tamsin the core."}],reward:{xp:{strength:1e4,crafting:5e3},items:{uncut_topaz:2}}},{id:"pale_flower",name:"The Pale Flower",diff:1,start:"old_moss",region:"Mirefen",steps:[{npc:"old_moss",say:["Bog lilies bloom where the lurkers sleep. Five, if you are brave."],hint:"Talk to Old Moss in Mirewatch."},{npc:"old_moss",need:{bog_lily:5},say:["Lovely. These will become a stew that keeps a body going for days."],give:{stew:5},hint:"Bring Old Moss 5 bog lilies."}],reward:{xp:{cooking:6e3,hitpoints:3e3}}},{id:"bog_keeps",name:"What the Bog Keeps",diff:2,start:"fen",region:"Mirefen",req:{skills:{defence:40}},steps:[{npc:"fen",say:["My sister wore a silver locket. The bog took her, and the lurkers guard the place.","Clear five of them and search the old causeway in the west."],hint:"Talk to Fen in Mirewatch."},{kill:"lurker",n:5,hint:"Defeat 5 bog lurkers."},{reach:{x:-2300,z:330,r:25},say:["Under a rotten plank on the old causeway, something silver glints."],give:{silver_locket:1},hint:"Search the old causeway west of Mirewatch."},{npc:"fen",need:{silver_locket:1},say:["It is hers. Thank you. I can stop looking now."],hint:"Bring the locket to Fen."}],reward:{xp:{defence:12e3,hitpoints:5e3},coins:3e3}},{id:"mire_witch",name:"The Mire Witch",diff:3,start:"fen",region:"Mirefen",req:{quests:["bog_keeps"],skills:{attack:55,strength:55,defence:50}},steps:[{npc:"fen",say:["The lurkers answer to a witch in the deep bog. Her hut is locked with an iron key she wears."],hint:"Talk to Fen."},{kill:"witch",n:1,hint:"Defeat the Mire Witch in the deep bog to the north west."},{reach:{x:-2350,z:650,r:10},say:["The key turns. Inside, among jars of things you would rather not name, is a scrap of an old map."],give:{old_map:1},hint:"Open the witch's hut with her key."},{npc:"fen",say:["The bog feels lighter. You keep the map. Maybe the Commander at Emberwatch can read it."],hint:"Tell Fen what you found."}],reward:{xp:{attack:25e3,strength:25e3,defence:2e4},coins:8e3}},{id:"venom_trade",name:"Venom Trade",diff:2,start:"hakim",region:"Redrock Badlands",req:{skills:{attack:45}},steps:[{npc:"hakim",say:["Healers in Harlow pay well for scorpion venom. Three vials. Do not get stung."],hint:"Talk to Hakim in Dustwell."},{drop:"scorpion",item:"scorpion_venom",chance:.35,hint:"Collect venom from canyon scorpions."},{npc:"hakim",need:{scorpion_venom:1},say:["One down. I said three. Go on."],hint:"Bring Hakim the first vial."},{drop:"scorpion",item:"scorpion_venom",chance:.35,hint:"Collect a second vial."},{npc:"hakim",need:{scorpion_venom:1},say:["Two. One more and we both get rich."],hint:"Bring Hakim the second vial."},{drop:"scorpion",item:"scorpion_venom",chance:.35,hint:"Collect a third vial."},{npc:"hakim",need:{scorpion_venom:1},say:["A pleasure doing business."],hint:"Bring Hakim the last vial."}],reward:{xp:{attack:15e3,hitpoints:8e3},coins:9e3}},{id:"old_kings",name:"Coins of the Old Kings",diff:2,start:"sela",region:"Redrock Badlands",steps:[{npc:"sela",say:["Dune raiders loot the old tombs. Their coins carry the faces of kings no one remembers.","Bring me five and I will tell you a story worth hearing."],hint:"Talk to Sela in Dustwell."},{npc:"sela",need:{ancient_coin:5},say:["The Sun Kings. They built a temple east of here and buried their relic inside."],hint:"Bring Sela 5 ancient coins (dune raiders carry them)."}],reward:{xp:{crafting:15e3},coins:5e3}},{id:"sun_relic",name:"The Sun Relic",diff:3,start:"sela",region:"Redrock Badlands",req:{quests:["old_kings"],skills:{mining:50,archery:40}},steps:[{npc:"sela",say:["The temple is the ring of stones east of Dustwell. The relic should be under the altar."],hint:"Talk to Sela."},{reach:{x:2450,z:2050,r:14},say:["You pry up the altar stone. The Sun Relic lies beside a folded map scrap."],give:{relic:1,map_piece_2:1},hint:"Search the Sun Kings' temple east of Dustwell."},{npc:"sela",need:{relic:1},say:["It is warm, even now. Keep the map scrap, I have no use for it."],hint:"Bring the relic to Sela."}],reward:{xp:{mining:2e4,archery:2e4},items:{uncut_sapphire:2},coins:6e3}},{id:"hold_the_wall",name:"Holding the Wall",diff:3,start:"commander",region:"The Ashen Reach",req:{skills:{attack:60,defence:60}},steps:[{npc:"commander",say:["Ash hounds probe the walls every night. Hunt ten of them."],hint:"Talk to Commander Thane at Emberwatch."},{kill:"hound",n:10,hint:"Defeat 10 ash hounds."},{npc:"commander",say:["Ten fewer at the gate. You fight like you mean it."],hint:"Report to the Commander."}],reward:{xp:{attack:4e4,strength:4e4,defence:4e4},coins:1e4,items:{emberite_shield:1}}},{id:"cartographer",name:"The Cartographer's Map",diff:3,start:"commander",region:"The Ashen Reach",req:{quests:["mire_witch","sun_relic","pirate_log"]},steps:[{npc:"commander",say:["Three scraps of the same map? The old cartographer drew the only way to the Throne of Ash.","Sage Tamsin in Cragholt can join them."],hint:"Show the Commander your map scraps."},{npc:"sage_tamsin",need:{old_map:1,map_piece_2:1,map_piece_3:1},say:["A swamp, a desert, a sea, all one map. There. Now it shows the hidden path."],give:{full_map:1},hint:"Bring all 3 map scraps to Sage Tamsin."}],reward:{xp:{crafting:3e4,hitpoints:2e4},coins:12e3}},{id:"star_fell",name:"A Star Fell",diff:3,start:"sage_tamsin",region:"The Ashen Reach",req:{quests:["heart_of_stone"],skills:{mining:85,smithing:85}},steps:[{npc:"sage_tamsin",say:["The star that woke the golems landed in the Ashen Reach. Find the crater."],hint:"Talk to Sage Tamsin."},{reach:{x:-2510,z:-1890,r:12},say:["The crater still glows. A shard of the star breaks off in your hand."],give:{star_shard:1},hint:"Find the meteor crater in the north of the Ashen Reach."},{npc:"sage_tamsin",need:{star_shard:1,starmetal_bar:3},say:["Starmetal and its mother shard. With these I can forge armor that ash cannot burn."],hint:"Bring Tamsin the shard and 3 starmetal bars."}],reward:{xp:{mining:8e4,smithing:8e4},items:{starmetal_body:1,starmetal_helm:1}}},{id:"tyrant",name:"The Tyrant of Ash",diff:4,start:"commander",region:"The Ashen Reach",req:{quests:["hold_the_wall","cartographer"],skills:{attack:75,strength:75,defence:75,hitpoints:75}},steps:[{npc:"commander",say:["With that map we can reach the Throne of Ash.","Cut through his knights first. Five should open the way."],hint:"Talk to Commander Thane."},{kill:"knight",n:5,hint:"Defeat 5 cinder knights guarding the path."},{kill:"tyrant",n:1,hint:"Defeat the Tyrant of Ash at his throne in the far south west of the Reach."},{npc:"commander",need:{ember_crown:1},say:["The Ember Crown. It is over. The valley will tell stories about you for a long, long time."],hint:"Bring the Ember Crown to Commander Thane."}],reward:{xp:{attack:15e4,strength:15e4,defence:15e4,hitpoints:1e5},coins:1e5,items:{starmetal_greatsword:1}}}],tu=Object.fromEntries(zn.map(s=>[s.id,s])),W=(s,e={},...t)=>{const n=document.createElement(s);for(const[i,r]of Object.entries(e))i==="class"?n.className=r:i.startsWith("on")?n.addEventListener(i.slice(2),r):i==="style"?Object.assign(n.style,r):n.setAttribute(i,r);for(const i of t.flat())i!=null&&n.append(i.nodeType?i:document.createTextNode(i));return n},nu=s=>s>=1e7?Math.floor(s/1e6)+"M":s>=1e5?Math.floor(s/1e3)+"K":String(s),H_={head:"Head",weapon:"Weapon",body:"Body",shield:"Shield",legs:"Legs",hands:"Hands",feet:"Feet",ring:"Ring",ammo:"Arrows"};class G_{constructor(e,t){this.root=e,this.stage=t,this.useItem=null,this.tab=null,e.innerHTML="",this.hud=W("div",{class:"hud"}),this.hp=W("div",{class:"hp"}),this.runBtn=W("button",{class:"chip",onclick:()=>{const n=this.game.player.d;n.run=!n.run,this.refreshHud()}}),this.top=W("div",{class:"top-left"},this.hp,this.runBtn),this.mini=W("canvas",{class:"minimap",width:192,height:192}),this.compass=W("div",{class:"compass"},"N"),this.miniWrap=W("div",{class:"mini-wrap"},this.mini,this.compass),this.log=W("div",{class:"log"}),this.toast=W("div",{class:"toast"}),this.xpLayer=W("div",{class:"xp-layer"}),this.splats=W("div",{class:"splats"}),this.useBar=W("div",{class:"use-bar hidden"}),this.tabs=W("div",{class:"tabs"}),this.panel=W("div",{class:"panel hidden"});for(const[n,i]of[["pack","Pack"],["skills","Skills"],["gear","Gear"],["quests","Quests"],["map","Map"],["menu","Menu"]])this.tabs.append(W("button",{class:"tab","data-tab":n,onclick:()=>this.openTab(n)},i));e.append(this.splats,this.hud),this.hud.append(this.top,this.miniWrap,this.toast,this.log,this.xpLayer,this.useBar,this.panel,this.tabs),this.modal=W("div",{class:"modal hidden"}),this.menu=W("div",{class:"ctx hidden"}),e.append(this.modal,this.menu),this.menu.addEventListener("pointerdown",n=>n.stopPropagation()),document.addEventListener("pointerdown",n=>{this.menu.contains(n.target)||this.menu.classList.add("hidden")},!0),this.lines=[],this.splatList=[],this.miniT=0}attach(e){this.game=e;const t=e.events;t.on("inv",()=>{this.tab==="pack"&&this.renderPack(),this.bankOpen&&this.renderBank(),this.shopOpen&&this.renderShop()}),t.on("equip",()=>{this.tab==="gear"&&this.renderGear(),this.tab==="pack"&&this.renderPack()}),t.on("bank",()=>this.bankOpen&&this.renderBank()),t.on("quests",()=>this.tab==="quests"&&this.renderQuests()),t.on("xp",()=>this.tab==="skills"&&this.renderSkills()),this.refreshHud(),this.message("Welcome to Lakebound."),this.buildMapImage()}refreshHud(){const e=this.game.player,t=Math.max(0,e.d.hp),n=e.maxHp;this.hp.innerHTML="";const i=W("div",{class:"hp-bar"},W("div",{class:"hp-fill",style:{width:`${t/n*100}%`}}));this.hp.append(W("span",{class:"hp-num"},`${t} / ${n}`),i),this.runBtn.textContent=e.d.run?"Running":"Walking",this.runBtn.classList.toggle("on",e.d.run)}message(e,t=""){this.lines.push({text:e,kind:t,t:performance.now()}),this.lines.length>6&&this.lines.shift(),this.log.innerHTML="";for(const n of this.lines)this.log.append(W("div",{class:"line "+n.kind},n.text));this.log.classList.remove("fade"),clearTimeout(this.logTimer),this.logTimer=setTimeout(()=>this.log.classList.add("fade"),9e3)}regionToast(e){this.toast.textContent=e,this.toast.classList.remove("show"),this.toast.offsetWidth,this.toast.classList.add("show")}xpDrop({skill:e,amt:t}){if(!t)return;const n=ki.find(r=>r.id===e),i=W("div",{class:"xp"},`+${t} ${n.name}`);this.xpLayer.append(i),setTimeout(()=>i.remove(),1800)}levelUp(e,t){const n=ki.find(r=>r.id===e);this.message(`Your ${n.name} level is now ${t}.`,"good");const i=W("div",{class:"levelup"},W("div",{class:"lu-title"},`${n.name} level ${t}`),W("div",{class:"lu-sub"},"Well done."));this.hud.append(i),setTimeout(()=>i.remove(),3200),this.refreshHud()}questComplete(e){const t=W("div",{class:"levelup quest"},W("div",{class:"lu-title"},"Quest complete"),W("div",{class:"lu-sub"},e.name));this.hud.append(t),setTimeout(()=>t.remove(),4e3),this.message(`Quest complete: ${e.name}.`,"good")}hitsplat(e,t,n=!1){const i=W("div",{class:"splat "+(t?"hit":"miss")+(n?" me":"")},t?String(t):"0");this.splats.append(i),this.splatList.push({el:i,target:e,t:0,hpBar:!n}),n&&this.refreshHud()}frame(e){const t=this.stage.camera,n=new C;for(const i of[...this.splatList]){i.t+=e;const r=i.target.obj;n.setFromMatrixPosition(r.matrixWorld),n.y+=(i.target.model?.height||2)*.75,n.project(t),i.el.style.transform=`translate(${(n.x*.5+.5)*innerWidth}px, ${(-n.y*.5+.5)*innerHeight-i.t*22}px) translate(-50%, -50%)`,i.el.style.opacity=String(Math.min(1,2.2-i.t*1.6)),i.t>1.3&&(i.el.remove(),this.splatList=this.splatList.filter(a=>a!==i))}this.#e(t),this.miniT-=e,this.miniT<=0&&(this.miniT=.25,this.drawMinimap(),this.refreshHud())}#e(e){this.bars||=new Map;const t=this.game,n=new C,i=new Set;for(const r of t.entities.monsters){if(r.dead||r.hp>=r.def.hp||Math.hypot(r.x-t.pos.x,r.z-t.pos.z)>40)continue;i.add(r);let a=this.bars.get(r);a||(a=W("div",{class:"mbar"},W("div",{class:"mbar-fill"})),this.splats.append(a),this.bars.set(r,a)),n.set(r.x,r.obj.position.y+r.model.height+.5,r.z).project(e),a.style.transform=`translate(${(n.x*.5+.5)*innerWidth}px, ${(-n.y*.5+.5)*innerHeight}px) translate(-50%, -50%)`,a.firstChild.style.width=`${r.hp/r.def.hp*100}%`,a.style.display=n.z<1?"block":"none"}for(const[r,a]of this.bars)i.has(r)||(a.remove(),this.bars.delete(r))}drawMinimap(){const e=this.game;if(!e?.streamer)return;if(!this.miniRig){const p=new Ca(-70,70,70,-70,1,2e3);p.layers.set(0),this.miniRig={cam:p,rt:new $t(192,192),buf:new Uint8Array(36864*4),img:this.mini.getContext("2d").createImageData(192,192)}}const{cam:t,rt:n,buf:i,img:r}=this.miniRig;t.position.set(e.pos.x,900,e.pos.z),t.up.set(0,0,-1),t.lookAt(e.pos.x,0,e.pos.z);const a=this.stage.renderer,o=this.stage.scene.fog;this.stage.scene.fog=null;const l=a.shadowMap.autoUpdate;a.shadowMap.autoUpdate=!1;const c=e.water.reflectionEnabled;e.water.reflectionEnabled=!1;const h=a.getRenderTarget();a.setRenderTarget(n),a.render(this.stage.scene,t),a.readRenderTargetPixels(n,0,0,192,192,i),a.setRenderTarget(h),this.stage.scene.fog=o,a.shadowMap.autoUpdate=l,e.water.reflectionEnabled=c;for(let p=0;p<192;p++)for(let v=0;v<192;v++){const m=((191-p)*192+v)*4,g=(p*192+v)*4;r.data[g]=Math.min(255,Math.pow(i[m]/255,1/2.2)*290),r.data[g+1]=Math.min(255,Math.pow(i[m+1]/255,1/2.2)*290),r.data[g+2]=Math.min(255,Math.pow(i[m+2]/255,1/2.2)*290),r.data[g+3]=255}const d=this.mini.getContext("2d");d.putImageData(r,0,0);const f=(p,v)=>[96+(p-e.pos.x)/140*192,96+(v-e.pos.z)/140*192],u=(p,v,m,g=3)=>{const[_,w]=f(p,v);_<0||w<0||_>192||w>192||(d.fillStyle=m,d.beginPath(),d.arc(_,w,g,0,7),d.fill())};for(const p of e.entities.list)Math.abs(p.x-e.pos.x)>75||Math.abs(p.z-e.pos.z)>75||(p.kind==="npc"?u(p.x,p.z,p.def.bank?"#f0d060":"#f2f2f2",3):p.kind==="monster"&&!p.dead&&u(p.x,p.z,"#e05040",2.5));for(const p of e.groundItems)u(p.x,p.z,"#ff4fd8",2);for(const p of e.net?.others?.values?.()||[])u(p.x,p.z,"#ffffff",3.5);d.fillStyle="#fff",d.fillRect(94,94,5,5),this.mini.style.transform=`rotate(${e.cam.yaw}rad)`,this.compass.style.transform=`rotate(${e.cam.yaw}rad) translateY(-104px) rotate(${-e.cam.yaw}rad)`}openTab(e){if(this.tab===e)return this.closePanel();this.tab=e;for(const t of this.tabs.children)t.classList.toggle("on",t.dataset.tab===e);this.panel.classList.remove("hidden"),this.panel.className="panel panel-"+e,{pack:()=>this.renderPack(),skills:()=>this.renderSkills(),gear:()=>this.renderGear(),quests:()=>this.renderQuests(),map:()=>this.renderMap(),menu:()=>this.renderMenu()}[e]()}closePanel(){this.tab=null,this.panel.classList.add("hidden");for(const e of this.tabs.children)e.classList.remove("on")}icon(e,t){const n=W("div",{class:"icon"},W("img",{src:C_(this.stage.renderer,e),alt:Ge(e).name,draggable:"false"}));return(t>1||Ge(e).stack)&&n.append(W("span",{class:"qty"},nu(t))),n}renderPack(){const e=this.game.player;this.panel.innerHTML="";const t=W("div",{class:"grid"});e.d.inv.forEach((n,i)=>{const r=W("button",{class:"cell"+(this.useItem?.slot===i?" sel":"")});if(n){r.append(this.icon(n.id,n.n)),r.addEventListener("click",o=>this.packTap(i,o)),r.addEventListener("contextmenu",o=>{o.preventDefault(),this.packMenu(i,o)});let a;r.addEventListener("pointerdown",o=>{a=setTimeout(()=>{a="done",this.packMenu(i,o)},450)}),r.addEventListener("pointerup",o=>{a==="done"&&(o.stopPropagation(),r.dataset.skip="1"),clearTimeout(a)})}t.append(r)}),this.panel.append(W("div",{class:"panel-head"},W("span",{},"Pack"),W("span",{class:"muted"},`${e.freeSlots()} free`)),t)}packTap(e,t){const n=t.currentTarget;if(n.dataset.skip){delete n.dataset.skip;return}const i=this.game.player,r=i.d.inv[e];if(!r)return;if(this.useItem){const o=this.useItem.id;return this.cancelUse(),e!==this.useItem?.slot?this.game.combine(o,r.id):void 0}if(this.bankOpen)return i.deposit(e,!0);if(this.shopOpen)return this.sell(e);const a=Ge(r.id);if(a.food)return this.game.eat(e);if(a.equip){const o=i.equipSlot(e);o&&this.message(o);return}this.startUse(e)}packMenu(e,t){const n=this.game.player,i=n.d.inv[e];if(!i)return;const r=Ge(i.id),a=[];r.food&&a.push({label:`Eat ${r.name}`,run:()=>this.game.eat(e)}),r.equip&&a.push({label:`Wear ${r.name}`,run:()=>{const l=n.equipSlot(e);l&&this.message(l)}}),a.push({label:`Use ${r.name}`,run:()=>this.startUse(e)}),a.push({label:`Drop ${r.name}`,run:()=>{const l=i.n;n.d.inv[e]=null,n.events.emit("inv"),this.game.dropToGround(i.id,l,this.game.pos.x,this.game.pos.z)}}),a.push({label:`Examine ${r.name}`,run:()=>this.message(r.examine||r.name)});const o=t.currentTarget?.getBoundingClientRect?.()||{left:t.clientX,top:t.clientY};this.contextMenu(o.left,o.top,a)}startUse(e){const t=this.game.player.d.inv[e];this.useItem={slot:e,id:t.id},this.useBar.textContent=`Use ${Ge(t.id).name} with...`,this.useBar.append(W("button",{class:"chip",onclick:()=>this.cancelUse()},"Cancel")),this.useBar.classList.remove("hidden"),this.tab==="pack"&&this.renderPack()}cancelUse(){this.useItem=null,this.useBar.classList.add("hidden"),this.tab==="pack"&&this.renderPack()}renderSkills(){const e=this.game.player;this.panel.innerHTML="";const t=W("div",{class:"skills"});for(const n of ki){const i=e.d.skills[n.id],r=yl(i),a=oa(r),o=oa(r+1),l=r>=Ms?100:(i-a)/(o-a)*100;t.append(W("button",{class:"skill",onclick:()=>this.skillGuide(n)},W("span",{class:"sk-dot",style:{background:"#"+n.color.toString(16).padStart(6,"0")}}),W("span",{class:"sk-name"},n.name),W("span",{class:"sk-lvl"},String(r)),W("div",{class:"sk-bar"},W("div",{style:{width:l+"%"}}))))}this.panel.append(W("div",{class:"panel-head"},W("span",{},"Skills"),W("span",{class:"muted"},`Total ${e.totalLevel}, combat ${e.combat}`)),t)}skillGuide(e){const t=this.game.player,n=t.d.skills[e.id],i=yl(n);this.modal.innerHTML="";const r=i>=Ms?`Level ${i}, the highest there is.`:`Level ${i}. ${(oa(i+1)-n).toLocaleString()} XP to level ${i+1}.`,a=W("div",{class:"make-list"});a.append(W("p",{class:"guide-how"},z_[e.id]),W("p",{class:"muted small"},`${n.toLocaleString()} XP total. ${r}`));let o=-1;for(const l of B_(e.id)){const c=l.lvl<10?1:Math.floor(l.lvl/10)*10;c!==o&&(o=c,a.append(W("div",{class:"guide-band"},c===1?"Levels 1 to 9":`Levels ${c} to ${c+9}`)));const h=i>=l.lvl,d=[l.xp?`${Math.round(l.xp)} XP each`:"",l.at||""].filter(Boolean).join(". ");a.append(W("div",{class:"make-row guide-row"+(h?"":" off")},l.id?this.icon(l.id,1):W("div",{class:"icon guide-lvl-only"}),W("div",{class:"make-text"},W("div",{},l.text),d?W("div",{class:"muted small"},d):""),W("div",{class:"guide-lvl"},String(l.lvl))))}this.modal.append(W("div",{class:"sheet"},W("div",{class:"sheet-head"},W("span",{},e.name),W("button",{class:"chip",onclick:()=>this.closeModal()},"Close")),a)),this.modal.className="modal"}renderGear(){const e=this.game.player;this.panel.innerHTML="";const t=W("div",{class:"gear"});for(const r of N_){const a=e.d.equip[r],o=W("button",{class:"cell gslot",onclick:()=>{const l=e.unequip(r);l&&this.message(l)}});a?o.append(this.icon(a.id,a.n)):o.append(W("span",{class:"slot-name"},H_[r])),t.append(o)}const n=e.bonuses(),i=W("div",{class:"styles"});for(const[r,a]of[["attack","Accurate"],["strength","Aggressive"],["defence","Defensive"]])i.append(W("button",{class:"chip"+(e.d.style===r?" on":""),onclick:()=>{e.d.style=r,this.renderGear()}},a));this.panel.append(W("div",{class:"panel-head"},W("span",{},"Gear"),W("span",{class:"muted"},"Tap an item to take it off")),t,W("div",{class:"stats"},`Attack +${Math.round(n.atk)}   Strength +${Math.round(n.str)}   Defence +${Math.round(n.def)}   Archery +${Math.round(n.rng)}`),W("div",{class:"muted small"},"Fighting style (which skill gets the XP)"),i)}renderQuests(){const e=this.game.quests;this.panel.innerHTML="";const t=W("div",{class:"quests"});for(const n of zn){const i=e.describe(n),r=W("button",{class:"quest-row "+i.st,onclick:()=>this.dialog({name:n.name,lines:[`${eu[n.diff]} quest in ${n.region}.`,i.text+(i.progress?` (${i.progress})`:""),...i.miss?.length?["You still need: "+i.miss.join(", ")+"."]:[]]})},W("span",{class:"q-name"},n.name),W("span",{class:"q-diff"},eu[n.diff]));t.append(r)}this.panel.append(W("div",{class:"panel-head"},W("span",{},"Quests"),W("span",{class:"muted"},`${e.doneCount()} of ${zn.length} done`)),t)}buildMapImage(){const e=this.game.streamer.far.geometry,t=257,n=e.attributes.color,i=e.attributes.position,r=W("canvas",{width:t,height:t}),a=r.getContext("2d"),o=a.createImageData(t,t);for(let l=0;l<t;l++)for(let c=0;c<t;c++){const h=l*t+c,d=h*4,f=i.getY(h);let u=n.getX(h),p=n.getY(h),v=n.getZ(h);f<0&&(u=.16,p=.45,v=.52);const m=.9+Math.max(-.25,Math.min(.25,(f-(i.getY(Math.max(0,h-t-1))||f))*.01));o.data[d]=Math.min(255,Math.pow(u,1/2.2)*255*m),o.data[d+1]=Math.min(255,Math.pow(p,1/2.2)*255*m),o.data[d+2]=Math.min(255,Math.pow(v,1/2.2)*255*m),o.data[d+3]=255}a.putImageData(o,0,0),this.mapImage=r}renderMap(){this.panel.innerHTML="";const e=512,t=W("canvas",{class:"worldmap",width:e,height:e}),n=t.getContext("2d");n.imageSmoothingEnabled=!0,n.drawImage(this.mapImage,0,0,e,e);const i=(o,l)=>[(o+4096)/8192*e,(l+4096)/8192*e];n.strokeStyle="rgba(214,190,140,0.9)",n.lineWidth=2;for(const o of Md)n.beginPath(),o.forEach(([l,c],h)=>{const[d,f]=i(l,c);h?n.lineTo(d,f):n.moveTo(d,f)}),n.stroke();n.font="600 12px -apple-system, system-ui, sans-serif",n.textAlign="center";for(const o of gr){const[l,c]=i(o.x,o.z);n.fillStyle="#f6efe0",n.beginPath(),n.arc(l,c,3.5,0,7),n.fill(),n.fillStyle="rgba(0,0,0,0.6)",n.fillText(o.name,l+1,c-7),n.fillStyle="#fff",n.fillText(o.name,l,c-8)}n.font="500 11px -apple-system, system-ui, sans-serif";for(const o of Ia){const[l,c]=i(o.x,o.z+o.r0*.55);n.fillStyle="rgba(255,255,255,0.75)",n.fillText(`${o.name} (${o.level})`,l,c)}const[r,a]=i(this.game.pos.x,this.game.pos.z);n.fillStyle="#ffde59",n.strokeStyle="#000",n.lineWidth=2,n.beginPath(),n.arc(r,a,5,0,7),n.fill(),n.stroke(),this.panel.append(W("div",{class:"panel-head"},W("span",{},"Map"),W("span",{class:"muted"},"Yellow dot is you")),t)}renderMenu(){const e=this.game,t=e.player;this.panel.innerHTML="";const n=Math.floor(t.d.playSeconds/3600),i=Math.floor(t.d.playSeconds%3600/60);this.panel.append(W("div",{class:"panel-head"},W("span",{},"Menu")),W("div",{class:"menu-list"},e.net?W("button",{class:"row",onclick:()=>e.net.openWorlds()},W("span",{},"Worlds"),W("span",{class:"muted"},e.net.worldLabel())):null,W("button",{class:"row",onclick:()=>{t.d.flags.autoRetaliate=t.d.flags.autoRetaliate===!1,this.renderMenu()}},W("span",{},"Fight back when attacked"),W("span",{class:"muted"},t.d.flags.autoRetaliate===!1?"Off":"On")),W("button",{class:"row",onclick:()=>{const r=this.stage.quality==="high"?"balanced":"high";localStorage.setItem("lakebound-quality",r),location.reload()}},W("span",{},"Graphics"),W("span",{class:"muted"},this.stage.quality==="high"?"Best looking":"Longer battery")),W("button",{class:"row",onclick:()=>{e.save(),this.message("Saved.")}},W("span",{},"Save now"),W("span",{class:"muted"},`Played ${n}h ${i}m`)),W("button",{class:"row danger",onclick:()=>this.confirm("Start over from scratch? Your character and items will be gone.",()=>{t.reset(),location.reload()})},W("span",{},"Start a new character"))))}dialog({name:e,lines:t,choices:n=null,onClose:i=null}){let r=0;const a=()=>{this.modal.innerHTML="";const o=r>=t.length-1,l=W("div",{class:"dialog"},W("div",{class:"d-name"},e),W("div",{class:"d-text"},t[r]||"")),c=W("div",{class:"d-btns"});if(!o)c.append(W("button",{class:"btn",onclick:()=>{r++,a()}},"Continue"));else if(n)for(const h of n)c.append(W("button",{class:"btn",onclick:()=>{this.closeModal(),h.run()}},h.label));else c.append(W("button",{class:"btn",onclick:()=>{this.closeModal(),i?.()}},"Close"));l.append(c),this.modal.append(l),this.modal.className="modal dialog-wrap"};a()}confirm(e,t){this.dialog({name:"Are you sure?",lines:[e],choices:[{label:"Yes",run:t},{label:"No",run:()=>{}}]})}closeModal(){this.modal.className="modal hidden",this.modal.innerHTML="",this.bankOpen=!1,this.shopOpen=null}contextMenu(e,t,n){this.menu.innerHTML="";for(const r of n)this.menu.append(W("button",{class:"ctx-row",onclick:()=>{this.menu.classList.add("hidden"),r.run()}},r.label));this.menu.append(W("button",{class:"ctx-row muted",onclick:()=>this.menu.classList.add("hidden")},"Cancel")),this.menu.classList.remove("hidden");const i=this.menu.getBoundingClientRect();this.menu.style.left=Math.min(innerWidth-i.width-8,Math.max(8,e-i.width/2))+"px",this.menu.style.top=Math.min(innerHeight-i.height-8,Math.max(8,t-10))+"px"}makeMenu(e,t,n){const i=this.game.player;this.modal.innerHTML="";const r=W("div",{class:"make-list"}),a=[...t].sort((o,l)=>la(i,l)-la(i,o)||o.lvl-l.lvl);for(const o of a){const l=la(i,o),c=Object.entries(o.needs).map(([f,u])=>`${u} ${Ge(f).name.toLowerCase()}`).join(", "),h=l?Math.min(...Object.entries(o.needs).map(([f,u])=>Math.floor(i.count(f)/u))):0,d=W("div",{class:"make-row"+(l?"":" off")},this.icon(o.id,o.qty||1),W("div",{class:"make-text"},W("div",{},Ge(o.id).name+((o.qty||1)>1?` x${o.qty}`:"")),W("div",{class:"muted small"},`Level ${o.lvl} ${ys(o.skill)}. Needs ${c}.`)));if(l){const f=W("div",{class:"make-btns"});for(const u of[1,5,"All"])f.append(W("button",{class:"chip",onclick:()=>{this.closeModal(),n(o,u==="All"?h:u)}},String(u)));d.append(f)}r.append(d)}this.modal.append(W("div",{class:"sheet"},W("div",{class:"sheet-head"},W("span",{},e),W("button",{class:"chip",onclick:()=>this.closeModal()},"Close")),r)),this.modal.className="modal"}openBank(){this.bankOpen=!0,this.renderBank(),this.tab!=="pack"&&this.openTab("pack")}renderBank(){const e=this.game.player;this.modal.innerHTML="";const t=W("div",{class:"grid bank-grid"}),n=Object.keys(e.d.bank).sort((i,r)=>(Ge(i).value||0)-(Ge(r).value||0));for(const i of n){const r=W("button",{class:"cell",onclick:()=>{const a=e.withdraw(i,Ge(i).stack?e.d.bank[i]:1);a&&this.message(a)}},this.icon(i,e.d.bank[i]));r.addEventListener("contextmenu",a=>{a.preventDefault(),this.contextMenu(a.clientX,a.clientY,[1,5,10,"All"].map(o=>({label:`Take ${o}`,run:()=>e.withdraw(i,o==="All"?e.d.bank[i]:o)})))}),t.append(r)}n.length||t.append(W("div",{class:"muted pad"},"Your bank is empty. Tap items in your pack to store them.")),this.modal.append(W("div",{class:"sheet"},W("div",{class:"sheet-head"},W("span",{},"Bank"),W("span",{},W("button",{class:"chip",onclick:()=>e.depositAll()},"Store all"),W("button",{class:"chip",onclick:()=>this.closeModal()},"Close"))),W("div",{class:"muted small pad"},"Tap to take one. Hold for more. Tap your pack to store."),t)),this.modal.className="modal side"}openShop(e){this.shopOpen=e,this.renderShop(),this.tab!=="pack"&&this.openTab("pack")}price(e){return Math.max(1,Math.round(Ge(e).value*1))}renderShop(){const e=this.shopOpen,t=this.game.player;this.modal.innerHTML="";const n=W("div",{class:"grid"});for(const i of e.stock){const r=W("button",{class:"cell",onclick:()=>this.buy(i)},this.icon(i,1),W("span",{class:"price"},nu(this.price(i))));n.append(r)}this.modal.append(W("div",{class:"sheet"},W("div",{class:"sheet-head"},W("span",{},e.name),W("button",{class:"chip",onclick:()=>this.closeModal()},"Close")),W("div",{class:"muted small pad"},`You have ${t.count("coins").toLocaleString()} coins. Tap to buy. Tap your pack to sell.`),n)),this.modal.className="modal side"}buy(e){const t=this.game.player,n=this.price(e);if(t.count("coins")<n)return this.message("You don't have enough coins.");if(!t.canAdd(e))return this.message("Your pack is full.");t.remove("coins",n),t.add(e,Ge(e).stack&&(e==="bait"||e==="feathers"||e==="thread")?20:1),this.renderShop()}sell(e){const t=this.game.player,n=t.d.inv[e];if(!n||n.id==="coins")return;const i=Ge(n.id);if(i.quest)return this.message("You can't sell that.");const r=Math.max(1,Math.floor(i.value*.4)),a=i.stack?n.n:1;t.removeSlot(e,a),t.add("coins",r*a),this.message(`Sold for ${r*a} coins.`),this.renderShop()}}const V_="modulepreload",W_=function(s,e){return new URL(s,e).href},iu={},X_=function(e,t,n){let i=Promise.resolve();if(t&&t.length>0){let c=function(h){return Promise.all(h.map(d=>Promise.resolve(d).then(f=>({status:"fulfilled",value:f}),f=>({status:"rejected",reason:f}))))};const a=document.getElementsByTagName("link"),o=document.querySelector("meta[property=csp-nonce]"),l=o?.nonce||o?.getAttribute("nonce");i=c(t.map(h=>{if(h=W_(h,n),h in iu)return;iu[h]=!0;const d=h.endsWith(".css"),f=d?'[rel="stylesheet"]':"";if(n)for(let p=a.length-1;p>=0;p--){const v=a[p];if(v.href===h&&(!d||v.rel==="stylesheet"))return}else if(document.querySelector(`link[href="${h}"]${f}`))return;const u=document.createElement("link");if(u.rel=d?"stylesheet":V_,d||(u.as="script"),u.crossOrigin="",u.href=h,l&&u.setAttribute("nonce",l),document.head.appendChild(u),d)return new Promise((p,v)=>{u.addEventListener("load",p),u.addEventListener("error",()=>v(new Error(`Unable to preload CSS for ${h}`)))})}))}function r(a){const o=new Event("vite:preloadError",{cancelable:!0});if(o.payload=a,window.dispatchEvent(o),!o.defaultPrevented)throw a}return i.then(a=>{for(const o of a||[])o.status==="rejected"&&r(o.reason);return e().catch(r)})},Ad=[];for(const s of _a){if(["dock","fort","ruin"].includes(s.type))continue;let e=null,t=1e9;for(const r of gr){const a=Math.hypot(r.x-s.x,r.z-s.z);a<t&&(t=a,e=r)}if(!e||t>140)continue;const n=s.rot||0,i={inn:7,chapel:7,bank:6,mill:5,tower:4,lighthouse:4}[s.type]||5.5;Ad.push([s.x+Math.sin(n)*i,s.z+Math.cos(n)*i,e.x,e.z])}function Rd(s,e){let t=1e9;for(const n of gr){const i=Math.hypot(s-n.x,e-n.z)-11;i<t&&(t=i)}if(t>160)return t;for(const[n,i,r,a]of Ad){const o=r-n,l=a-i,c=o*o+l*l,h=Math.max(0,Math.min(1,((s-n)*o+(e-i)*l)/c)),d=Math.hypot(s-n-o*h,e-i-l*h);d<t&&(t=d)}return t}const wt=s=>new Re(s),mt={grass:wt(4284703),grassDry:wt(8027452),forest:wt(2899746),sand:wt(11049588),wetSand:wt(7301717),lakeBed:wt(9407084),rock:wt(6971736),rockDark:wt(4143669),cliff:wt(9205859),snow:wt(15922680),field1:wt(11045178),field2:wt(8019004),field3:wt(5929510),meadow:wt(5073956),tundra:wt(7041624),moss:wt(5069370),seaGrass:wt(5933620),dune:wt(12364928),mud:wt(4867632),bog:wt(3951146),peat:wt(5917236),redSand:wt(12874812),redRock:wt(10242604),paleRock:wt(14262384),ash:wt(3814964),basalt:wt(2368034),ember:wt(6957594),road:wt(9074006),roadEdge:wt(7236164)},sn=new Re,Qr=new Re;function q_(s,e,t,n,i){const r=fc(s,t),a=Ot(s*.02,t*.02,3),o=oi(s*.004+40,t*.004);if(i.copy(mt.grass).lerp(mt.grassDry,Ke(-.1,.6,a*.7+o*.5)*.6),i.lerp(mt.forest,Ke(6,30,e)*.5*(1-Ke(110,170,e))),r.harlow>0){const v=Math.floor((s+oi(t*.01,1)*8)/46),m=Math.floor((t+oi(s*.01,2)*8)/34),g=Math.abs(Math.sin(v*127.1+m*311.7)*43758.5)%1,_=g<.3?mt.field1:g<.48?mt.field2:g<.7?mt.field3:mt.meadow;sn.copy(_).multiplyScalar(.92+a*.12),i.lerp(sn,r.harlow*(1-Ke(30,60,e)))}r.cragholt>0&&(sn.copy(mt.tundra).lerp(mt.moss,Ke(-.2,.4,o)),i.lerp(sn,r.cragholt)),r.saltreach>0&&i.lerp(sn.copy(mt.seaGrass).lerp(mt.grassDry,Ke(0,.7,a)*.5),r.saltreach),r.mirefen>0&&(sn.copy(mt.bog).lerp(mt.peat,Ke(-.2,.5,a)).lerp(mt.mud,Ke(2,.6,e)),i.lerp(sn,r.mirefen)),r.redrock>0&&(sn.copy(mt.redSand).lerp(mt.paleRock,Ke(.2,.8,a)*.4),i.lerp(sn,r.redrock)),r.ashen>0&&(sn.copy(mt.ash).lerp(mt.basalt,Ke(-.2,.4,o)).lerp(mt.ember,Ke(.55,.8,a)*.5),i.lerp(sn,r.ashen));const l=Sd(s,t),c=1.6+l*3+(r.saltreach||0)*2;r.mirefen>.5||i.lerp(l>.1?mt.dune:mt.sand,1-Ke(c*.4,c,e)),e<.2&&i.copy(mt.wetSand).lerp(mt.lakeBed,Ke(.2,-6,e));const h=Math.max(Ke(.28,.5,n+a*.08),Ke(190,260,e+a*40)*(1-(r.cragholt||0)*.5));h>0&&(r.redrock>.3?sn.copy(mt.redRock).lerp(mt.paleRock,Ke(-.3,.5,o)*.5):r.ashen>.3?sn.copy(mt.basalt).lerp(mt.rockDark,.4):(sn.copy(mt.rock).lerp(mt.rockDark,Ke(-.3,.5,o)),e>40&&n>.45&&sn.lerp(mt.cliff,.5)),i.lerp(sn,h));const d=290-(r.cragholt||0)*120,f=Ke(d,d+60,e+a*60)*(1-Ke(.45,.7,n))*(1-(r.redrock||0))*(1-(r.ashen||0));i.lerp(mt.snow,f);const u=uc(s,t).d;u<6&&(Qr.copy(mt.road).multiplyScalar(.9+a*.15),i.lerp(Qr,1-Ke(3,5.5,u+a*1.2)));const p=Rd(s,t);return p<5&&(Qr.copy(mt.road).multiplyScalar(.84+a*.18),i.lerp(Qr,(1-Ke(1.2,4.2,p+a*1.5))*.9)),i}function Cd(s,e,t,n){if(e<1.8||n>.42)return null;const i=fc(s,t),r=Ot(s*.008,t*.008,3);if(i.ashen>.5)return r>.25?{kind:"dead",density:.12}:null;if(i.redrock>.5)return r>.1?{kind:"cactus",density:.08}:{kind:"scrub",density:.05};if(i.mirefen>.5)return r>-.1?{kind:r>.3?"dead":"willow",density:.35}:null;if(i.harlow>.5)return r>.3?{kind:"oak",density:.45}:r>0?{kind:"bush",density:.04}:null;if(i.saltreach>.5)return r>.15?{kind:"pine",density:.4}:r>-.1?{kind:"bush",density:.05}:null;if(i.cragholt>.5)return e<190&&r>.1?{kind:"pine",density:.4}:null;if(e>240)return null;const a=r+.25-(e>160?(e-160)/120:0);return a>0?{kind:r>.45&&e<40?"oak":"pine",density:Math.min(1,a*1.4)}:null}function su(s,{far:e=!1}={}){const t=new wn({vertexColors:!0,roughness:.95,metalness:0});return t.userData.focus={value:new C(0,0,0)},t.onBeforeCompile=n=>{n.uniforms.detailMap={value:s},n.uniforms.focus=t.userData.focus,n.vertexShader=n.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vWPos;
varying vec3 vWNrm;
uniform vec3 focus;`).replace("#include <begin_vertex>",e?`#include <begin_vertex>
        {
          vec3 wp0 = (modelMatrix * vec4(transformed, 1.0)).xyz;
          float dd = length(wp0.xz - focus.xy);
          transformed.y -= 60.0 * (1.0 - smoothstep(focus.z - 40.0, focus.z, dd));
        }`:"#include <begin_vertex>").replace("#include <worldpos_vertex>",`#include <worldpos_vertex>
vWPos = (modelMatrix * vec4(transformed,1.0)).xyz;
vWNrm = normalize(mat3(modelMatrix) * objectNormal);`),n.fragmentShader=n.fragmentShader.replace("#include <common>",`#include <common>
uniform sampler2D detailMap;
varying vec3 vWPos;
varying vec3 vWNrm;`).replace("#include <color_fragment>",`#include <color_fragment>
        vec3 bw = abs(vWNrm); bw = pow(bw, vec3(4.0)); bw /= (bw.x + bw.y + bw.z);
        vec4 tx = texture2D(detailMap, vWPos.zy * vec2(0.03, 0.045));
        vec4 ty = texture2D(detailMap, vWPos.xz * 0.025);
        vec4 tz = texture2D(detailMap, vWPos.xy * vec2(0.03, 0.045));
        vec4 d = tx * bw.x + ty * bw.y + tz * bw.z;
        vec4 fine = texture2D(detailMap, vWPos.xz * 0.21);
        float steep = 1.0 - bw.y;
        float strata = mix(1.0, 0.86 + 0.22 * (tx.g * bw.x + tz.g * bw.z) / max(0.001, bw.x + bw.z), steep);
        diffuseColor.rgb *= (0.74 + 0.52 * d.r) * strata * (0.82 + 0.36 * fine.b);
        diffuseColor.rgb *= mix(vec3(1.0), vec3(1.06, 1.0, 0.86), smoothstep(0.55, 0.8, texture2D(detailMap, vWPos.xz * 0.006).r) * bw.y);
      `).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      {
        vec3 bw2 = abs(vWNrm); bw2 = pow(bw2, vec3(4.0)); bw2 /= (bw2.x + bw2.y + bw2.z);
        float e = 0.004;
        vec2 ux = vWPos.zy * vec2(0.03, 0.045), uz = vWPos.xy * vec2(0.03, 0.045);
        float hx0 = texture2D(detailMap, ux).r, hx1 = texture2D(detailMap, ux + vec2(e, 0.0)).r, hx2 = texture2D(detailMap, ux + vec2(0.0, e)).r;
        float hz0 = texture2D(detailMap, uz).r, hz1 = texture2D(detailMap, uz + vec2(e, 0.0)).r, hz2 = texture2D(detailMap, uz + vec2(0.0, e)).r;
        vec3 bumpW = vec3(0.0, (hx2 - hx0) * bw2.x + (hz2 - hz0) * bw2.z, 0.0) * 6.0;
        bumpW.z += (hx1 - hx0) * bw2.x * 6.0; bumpW.x += (hz1 - hz0) * bw2.z * 6.0;
        vec3 nW = normalize(vWNrm - bumpW * (1.0 - bw2.y));
        normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);
      }`)},t}function ru(s,e,t,n){const i=t+1,r=new Float32Array(i*i);for(let a=0;a<i;a++)for(let o=0;o<i;o++)r[a*i+o]=Bt(s+o*n,e+a*n);return r}function au(s,e,t,n,i,{forestTint:r=!1}={}){const a=t+1,o=new Hi(t*n,t*n,t,t);o.rotateX(-Math.PI/2),o.translate(s+t*n/2,0,e+t*n/2);const l=o.attributes.position;for(let u=0;u<a;u++)for(let p=0;p<a;p++)l.setY(u*a+p,i[u*a+p]);o.computeVertexNormals();const c=o.attributes.normal,h=new Float32Array(l.count*3),d=new Re,f=new Re(2504735);for(let u=0;u<l.count;u++){const p=l.getX(u),v=l.getY(u),m=l.getZ(u),g=1-c.getY(u);if(q_(p,v,m,g,d),r){const _=Cd(p,v,m,g);_&&(_.kind==="pine"||_.kind==="oak"||_.kind==="willow")&&d.lerp(f,Math.min(.85,_.density))}h[u*3]=d.r,h[u*3+1]=d.g,h[u*3+2]=d.b}return o.setAttribute("color",new gn(h,3)),o.computeBoundingSphere(),o}const fn=256,cs=64,zs=fn/cs,ni=3,Y_=1;class $_{constructor(e,t){this.scene=e,this.mat=su(t),this.farMat=su(t,{far:!0}),this.chunks=new Map,this.queue=[],this.focus=new ne(1e9,1e9),this.treeMat=wl(),this.floraGeo={};for(const[n,i]of Object.entries(Jh))this.floraGeo[n]={near:i.geo(),far:i.far()};this.extraPerChunk=[]}buildFar(e){const n=m_.half*2/256,i=-4096,r=-4096,a=ru(i,r,256,n);e?.(.5);const o=au(i,r,256,n,a,{forestTint:!0});this.far=new ut(o,this.farMat),this.far.receiveShadow=!0,this.far.name="far-terrain",this.scene.add(this.far)}key(e,t){return e+","+t}setFocus(e,t,{immediate:n=!1}={}){const i=Math.floor(e/fn),r=Math.floor(t/fn);if(this.focusPos={x:e,z:t},i===this.focus.x&&r===this.focus.y&&!n)return;this.focus.set(i,r);const a=new Set,o=[];for(let l=-ni;l<=ni;l++)for(let c=-ni;c<=ni;c++){const h=this.key(i+c,r+l);a.add(h),this.chunks.has(h)||o.push([i+c,r+l,Math.max(Math.abs(c),Math.abs(l))])}o.sort((l,c)=>l[2]-c[2]),this.queue=o;for(const[l,c]of this.chunks)a.has(l)||this.#t(l,c);if(n)for(;this.queue.length;)this.#e(...this.queue.shift());this.#n()}update(e=6){const t=performance.now();for(;this.queue.length&&performance.now()-t<e;){const[a,o]=this.queue.shift();this.chunks.has(this.key(a,o))||this.#e(a,o),this.#n()}let n=1e9;const i=this.focus.x,r=this.focus.y;for(let a=-ni;a<=ni;a++)for(let o=-ni;o<=ni;o++)if(!this.chunks.has(this.key(i+o,r+a))){const l=(i+o+.5)*fn,c=(r+a+.5)*fn;n=Math.min(n,Math.hypot(l-this.focusPos.x,c-this.focusPos.z)-fn*.75)}n===1e9&&(n=ni*fn+fn*.4),this.farMat.userData.focus.value.set(this.focusPos.x,this.focusPos.z,Math.max(0,n))}#e(e,t){const n=e*fn,i=t*fn,r=ru(n,i,cs,zs),a=au(n,i,cs,zs,r),o=new ut(a,this.mat);o.receiveShadow=!0,o.name="terrain";const l=new Qe;l.add(o);const c={cx:e,cz:t,x0:n,z0:i,h:r,mesh:o,group:l,flora:[]};this.#i(c);for(const h of this.extraPerChunk)h(c);this.scene.add(l),this.chunks.set(this.key(e,t),c)}#t(e,t){this.scene.remove(t.group),t.mesh.geometry.dispose();for(const n of t.flora)n.near.dispose?.(),n.far.dispose?.();t.onUnload?.(),this.chunks.delete(e)}#i(e){const t=Gi(e.cx*73856093^e.cz*19349663),n={};for(let h=0;h<520;h++){const d=e.x0+t()*fn,f=e.z0+t()*fn,u=this.heightAt(d,f,e),p=this.slopeAt(d,f,e),v=Cd(d,u,f,p);!v||t()>v.density||this.isReserved?.(d,f)||(n[v.kind]||=[]).push([d,u,f,t(),t(),t()])}const i=new dt,r=new ci,a=new C,o=new C,l=new $n,c=new Re;for(const[h,d]of Object.entries(n)){const f=this.floraGeo[h],[u,p]=Jh[h].size,v=new ga(f.near,this.treeMat,d.length),m=new ga(f.far,this.treeMat,d.length);d.forEach(([g,_,w,y,E,T],x)=>{const b=u+(p-u)*y;l.set((E-.5)*.06,T*Math.PI*2,(y-.5)*.06),r.setFromEuler(l),a.set(b*(.85+E*.3),b,b*(.85+T*.3)),o.set(g,_-.3,w),i.compose(o,r,a),v.setMatrixAt(x,i),m.setMatrixAt(x,i);const D=.82+E*.3;c.setRGB(D*(.95+T*.1),D,D*(.9+y*.1)),v.setColorAt(x,c),m.setColorAt(x,c)}),v.castShadow=!0,v.receiveShadow=!0,m.castShadow=!1,v.computeBoundingSphere(),m.computeBoundingSphere(),e.group.add(v,m),e.flora.push({near:v,far:m})}}#n(){for(const e of this.chunks.values()){const n=Math.max(Math.abs(e.cx-this.focus.x),Math.abs(e.cz-this.focus.y))<=Y_;for(const i of e.flora)i.near.visible=n,i.far.visible=!n;e.mesh.castShadow=!1}}chunkAt(e,t){return this.chunks.get(this.key(Math.floor(e/fn),Math.floor(t/fn)))}heightAt(e,t,n=this.chunkAt(e,t)){if(!n)return Bt(e,t);const i=(e-n.x0)/zs,r=(t-n.z0)/zs,a=Math.min(cs-1,Math.max(0,Math.floor(i))),o=Math.min(cs-1,Math.max(0,Math.floor(r))),l=i-a,c=r-o,h=cs+1,d=n.h,f=d[o*h+a],u=d[(o+1)*h+a],p=d[(o+1)*h+a+1],v=d[o*h+a+1];return l+c<=1?f+(v-f)*l+(u-f)*c:p+(u-p)*(1-l)+(v-p)*(1-c)}slopeAt(e,t,n){const i=zs,r=this.heightAt(e+i,t,n)-this.heightAt(e-i,t,n),a=this.heightAt(e,t+i,n)-this.heightAt(e,t-i,n);return 1-2*i/Math.hypot(r,2*i,a)}}class Z_ extends ut{constructor(e,{normals:t,depth:n,depthExtent:i,sunDirection:r,reflectRes:a=512}){super(e);const o=new $t(a,a,{type:on});this.renderTarget=o;const l=new dt,c=new pn,h=new C;this.material=new an({fog:!0,lights:!1,transparent:!1,uniforms:bi.merge([ye.fog,{mirrorSampler:{value:o.texture},normalSampler:{value:t},depthMap:{value:n},depthExtent:{value:i},depthCenter:{value:new ne},textureMatrix:{value:l},time:{value:0},sunDirection:{value:r},sunColor:{value:new Re(16773852)},eye:{value:h},shallow:{value:new Re(5227711)},deep:{value:new Re(1003363)},skyTint:{value:new Re(10275038)},rain:{value:0},night:{value:0},moonDir:{value:new C(0,1,0)}}]),vertexShader:`
        uniform mat4 textureMatrix;
        varying vec4 mirrorCoord;
        varying vec3 wPos;
        #include <common>
        #include <fog_pars_vertex>
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          wPos = wp.xyz;
          mirrorCoord = textureMatrix * wp;
          vec4 mvPosition = viewMatrix * wp;
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,fragmentShader:`
        uniform sampler2D mirrorSampler;
        uniform sampler2D normalSampler;
        uniform sampler2D depthMap;
        uniform vec2 depthExtent;
        uniform vec2 depthCenter;
        uniform float time;
        uniform float rain;
        uniform float night;
        uniform vec3 moonDir;
        uniform vec3 sunDirection;
        uniform vec3 sunColor;
        uniform vec3 eye;
        uniform vec3 shallow;
        uniform vec3 deep;
        uniform vec3 skyTint;
        varying vec4 mirrorCoord;
        varying vec3 wPos;
        #include <common>
        #include <fog_pars_fragment>
        vec3 waveNormal(vec2 p, float dist) {
          vec2 u0 = p / 41.0 + vec2(time / 37.0, time / 53.0);
          vec2 u1 = p / 67.0 - vec2(time / -41.0, time / 61.0);
          vec2 u2 = p / 9.0 + vec2(time / 11.0, -time / 13.0);
          vec3 n = texture2D(normalSampler, u0).rgb + texture2D(normalSampler, u1).rgb;
          n += (texture2D(normalSampler, u2).rgb - 0.5) * (1.0 - smoothstep(30.0, 160.0, dist)) * (0.6 + rain * 1.5);
          n = n * 2.0 - 2.0;
          return normalize(vec3(n.x, n.z * 2.2 / (1.0 + rain), n.y));
        }
        void main() {
          vec3 toEye = eye - wPos;
          float dist = length(toEye);
          vec3 V = toEye / dist;
          vec3 N = waveNormal(wPos.xz, dist);
          N = normalize(mix(N, vec3(0.0, 1.0, 0.0), smoothstep(200.0, 900.0, dist) * 0.7));

          vec2 duv = ((wPos.xz - depthCenter) / depthExtent) * 0.5 + 0.5;
          float inside = step(0.0, duv.x) * step(duv.x, 1.0) * step(0.0, duv.y) * step(duv.y, 1.0);
          float depth = mix(1.0, texture2D(depthMap, duv).r, inside);

          vec2 distortion = N.xz * (0.002 + 1.2 / dist) * 12.0;
          vec3 refl = texture2D(mirrorSampler, mirrorCoord.xy / mirrorCoord.w + distortion).rgb;

          float cosT = max(dot(V, N), 0.0);
          float fres = 0.025 + 0.975 * pow(1.0 - cosT, 5.0);
          fres = clamp(fres * 0.9 + 0.06, 0.0, 0.85);

          // Body color: turquoise over the shallows fading to deep teal.
          float d = smoothstep(0.0, 0.85, depth);
          vec3 body = mix(shallow, deep, d);
          body *= 0.75 + 0.35 * max(dot(sunDirection, vec3(0.0, 1.0, 0.0)), 0.0);
          // Bottom showing through right at the edge.
          body = mix(vec3(0.62, 0.66, 0.52), body, smoothstep(0.0, 0.08, depth));

          body *= mix(1.0, 0.16, night);
          vec3 col = mix(body, refl, fres);

          vec3 R = reflect(-sunDirection, N);
          float spec = pow(max(dot(V, R), 0.0), 220.0) * 3.0 + pow(max(dot(V, R), 0.0), 24.0) * 0.08;
          col += sunColor * spec * (1.0 - rain) * (1.0 - night);
          vec3 Rm = reflect(-moonDir, N);
          col += vec3(0.6, 0.72, 1.0) * pow(max(dot(V, Rm), 0.0), 160.0) * 1.2 * night * (1.0 - rain);

          // Shore foam band.
          float foamLine = 1.0 - smoothstep(0.0, 0.035, depth);
          float foamN = texture2D(normalSampler, wPos.xz / 7.0 + time * 0.03).r;
          col = mix(col, vec3(0.92, 0.95, 0.95) * mix(1.0, 0.2, night), foamLine * smoothstep(0.45, 0.7, foamN) * 0.7 * inside);

          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`});const d=this.material.uniforms;d.mirrorSampler.value=o.texture,d.normalSampler.value=t,d.depthMap.value=n,d.textureMatrix.value=l,d.eye.value=h,d.sunDirection.value=r;const f=new si,u=new C,p=new C,v=new C,m=new dt,g=new C,_=new Lt,w=new C,y=new C,E=new Lt;this.reflectionEnabled=!0,this.onBeforeRender=(T,x,b)=>{if(!this.reflectionEnabled||(p.setFromMatrixPosition(this.matrixWorld),v.setFromMatrixPosition(b.matrixWorld),m.extractRotation(this.matrixWorld),u.set(0,0,1).applyMatrix4(m),w.subVectors(p,v),w.dot(u)>0))return;w.reflect(u).negate().add(p),m.extractRotation(b.matrixWorld),g.set(0,0,-1).applyMatrix4(m).add(v),y.subVectors(p,g).reflect(u).negate().add(p),c.position.copy(w),c.up.set(0,1,0).applyMatrix4(m).reflect(u),c.lookAt(y),c.far=b.far,c.updateMatrixWorld(),c.projectionMatrix.copy(b.projectionMatrix),l.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),l.multiply(c.projectionMatrix).multiply(c.matrixWorldInverse),f.setFromNormalAndCoplanarPoint(u,p).applyMatrix4(c.matrixWorldInverse),_.set(f.normal.x,f.normal.y,f.normal.z,f.constant);const D=c.projectionMatrix;E.x=(Math.sign(_.x)+D.elements[8])/D.elements[0],E.y=(Math.sign(_.y)+D.elements[9])/D.elements[5],E.z=-1,E.w=(1+D.elements[10])/D.elements[14],_.multiplyScalar(2/_.dot(E)),D.elements[2]=_.x,D.elements[6]=_.y,D.elements[10]=_.z+1,D.elements[14]=_.w,h.setFromMatrixPosition(b.matrixWorld);const R=T.getRenderTarget(),I=T.shadowMap.autoUpdate;this.visible=!1,T.shadowMap.autoUpdate=!1,T.setRenderTarget(o),T.state.buffers.depth.setMask(!0),T.autoClear===!1&&T.clear();const U=c.layers.mask;c.layers.set(0),T.render(x,c),c.layers.mask=U,this.visible=!0,T.shadowMap.autoUpdate=I,T.setRenderTarget(R);const H=b.viewport;H!==void 0&&T.state.viewport(H)}}}class K_{constructor(e,{half:t=512,res:n=256}={}){this.heightAt=e,this.half=t,this.res=n,this.data=new Uint8Array(n*n*4),this.texture=new dr(this.data,n,n),this.texture.magFilter=Yt,this.texture.minFilter=Yt,this.extent=new ne(t,t),this.center=new ne(1e9,1e9)}update(e,t,n=!1){if(!n&&Math.hypot(e-this.center.x,t-this.center.y)<this.half*.35)return!1;const i=64,r=Math.round(e/i)*i,a=Math.round(t/i)*i;this.center.set(r,a);const{res:o,half:l,data:c}=this;for(let h=0;h<o;h++)for(let d=0;d<o;d++){const f=r+(d/(o-1)*2-1)*l,u=a+(h/(o-1)*2-1)*l,p=this.heightAt(f,u),v=(h*o+d)*4;c[v]=Math.min(255,Math.max(0,-p/18*255)),c[v+3]=255}return this.texture.needsUpdate=!0,!0}}function Pd(s,e,t){const n=Gi(t),i=new Float32Array(e*e);for(let a=0;a<i.length;a++)i[a]=n();const r=new Float32Array(s*s);for(let a=0;a<s;a++)for(let o=0;o<s;o++){const l=o/s*e,c=a/s*e,h=Math.floor(l),d=Math.floor(c),f=l-h,u=c-d,p=f*f*(3-2*f),v=u*u*(3-2*u),m=i[d%e*e+h%e],g=i[d%e*e+(h+1)%e],_=i[(d+1)%e*e+h%e],w=i[(d+1)%e*e+(h+1)%e];r[a*s+o]=(m+(g-m)*p)*(1-v)+(_+(w-_)*p)*v}return r}function Pl(s,e,t=5,n=4){const i=new Float32Array(s*s);let r=.5,a=0;for(let o=0;o<t;o++){const l=Pd(s,n<<o,e+o*31);for(let c=0;c<i.length;c++)i[c]+=l[c]*r;a+=r,r*=.5}for(let o=0;o<i.length;o++)i[o]/=a;return i}function J_(s=256){const e=Pl(s,101,5,8),t=new Uint8Array(s*s*4);for(let i=0;i<s;i++)for(let r=0;r<s;r++){const a=i*s+r,o=e[i*s+(r+1)%s]-e[i*s+(r-1+s)%s],l=e[(i+1)%s*s+r]-e[(i-1+s)%s*s+r],c=-o*6,h=-l*6,d=1,f=Math.hypot(c,h,d);t[a*4]=(c/f*.5+.5)*255,t[a*4+1]=(h/f*.5+.5)*255,t[a*4+2]=(d/f*.5+.5)*255,t[a*4+3]=255}const n=new dr(t,s,s);return n.wrapS=n.wrapT=er,n.generateMipmaps=!0,n.minFilter=Gn,n.magFilter=Yt,n.needsUpdate=!0,n}function Q_(s=256){const e=Pl(s,5,6,4),t=Pl(s,9,3,16),n=Pd(s,64,77),i=new Uint8Array(s*s*4);for(let a=0;a<s;a++)for(let o=0;o<s;o++){const l=a*s+o,c=.5+.5*Math.sin(a/s*Math.PI*2*14+t[l]*9);i[l*4]=e[l]*255,i[l*4+1]=c*255,i[l*4+2]=n[l]*255,i[l*4+3]=255}const r=new dr(i,s,s);return r.wrapS=r.wrapT=er,r.generateMipmaps=!0,r.minFilter=Gn,r.magFilter=Yt,r.anisotropy=4,r.needsUpdate=!0,r}function j_(s=64){const e=document.createElement("canvas");e.width=e.height=s;const t=e.getContext("2d"),n=t.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);n.addColorStop(0,"rgba(255,255,255,1)"),n.addColorStop(.4,"rgba(255,255,255,0.5)"),n.addColorStop(1,"rgba(255,255,255,0)"),t.fillStyle=n,t.fillRect(0,0,s,s);const i=new lp(e);return i.colorSpace=Sn,i}function eM(){const s=new Qe,{x:e,z:t}=E_.waterfall;let n=0,i=t;for(let m=-150;m>-330;m-=1)if(Bt(e,m)>120){i=m;break}for(let m=i;m>i-40;m-=1)n=Math.max(n,Bt(e,m));const r=0,a=n-r,o=9,l=new Hi(o,a,6,30),c=l.attributes.position;for(let m=0;m<c.count;m++){const g=(c.getY(m)+a/2)/a;c.setZ(m,(1-g)*9+Math.sin(g*3.14)*2),c.setX(m,c.getX(m)*(.8+(1-g)*.6))}const h=new an({transparent:!0,depthWrite:!1,side:Nn,fog:!0,uniforms:bi.merge([ye.fog,{time:{value:0}}]),vertexShader:`varying vec2 vUv;
      #include <common>
      #include <fog_pars_vertex>
      void main(){ vUv = uv; vec4 mvPosition = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`,fragmentShader:`uniform float time; varying vec2 vUv;
      #include <common>
      #include <fog_pars_fragment>
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        vec2 p = vec2(vUv.x*7.0, vUv.y*5.0 + time*2.2);
        float s = n(p*vec2(1.0,0.25))*0.6 + n(p*vec2(3.0,0.6)+3.1)*0.4;
        float edge = smoothstep(0.0,0.22,vUv.x)*smoothstep(1.0,0.78,vUv.x);
        float a = edge * (0.45 + 0.55*smoothstep(0.35,0.8,s));
        vec3 c = mix(vec3(0.72,0.84,0.88), vec3(1.0), smoothstep(0.4,0.9,s));
        gl_FragColor = vec4(c*1.15, a*0.92);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`}),d=new ut(l,h);d.position.set(e,r+a/2,i+4),s.add(d);const f=j_(),u=[];for(let m=0;m<26;m++){const g=new Du({map:f,color:16777215,transparent:!0,opacity:.18,depthWrite:!1,fog:!0}),_=new ip(g);_.userData={a:Jt()*6.28,r:4+Jt()*18,sp:.2+Jt()*.4,k:14+Jt()*22,y0:Jt()},s.add(_),u.push(_)}const p=i+12;function v(m){h.uniforms.time.value=m;for(const g of u){const _=g.userData,w=(_.y0+m*_.sp*.1)%1;g.position.set(e+Math.cos(_.a+m*.05)*_.r,1+w*30,p+Math.sin(_.a)*_.r*.5),g.scale.setScalar(_.k*(.6+w)),g.material.opacity=.22*(1-w)}}return{group:s,update:v,top:n,faceZ:i}}const tM=(s,e)=>_a.some(t=>Math.abs(t.x-s)<9&&Math.abs(t.z-e)<9);function nM(){const s=[],e=[];for(let r=0;r<7;r++){const a=r/7*Math.PI*2+Math.random()*.5,o=.15+Math.random()*.25,l=.55+Math.random()*.5,c=.06,h=Math.cos(a)*.08,d=Math.sin(a)*.08,f=-Math.sin(a)*c,u=Math.cos(a)*c,p=h+Math.cos(a)*o,v=d+Math.sin(a)*o;s.push(h-f,0,d-u,h+f,0,d+u,p,l,v),e.push(.09,.15,.04,.09,.15,.04,.22,.32,.09)}const n=new zt;n.setAttribute("position",new vt(s,3)),n.setAttribute("color",new vt(e,3)),n.computeVertexNormals();const i=n.attributes.normal;for(let r=0;r<i.count;r++)i.setXYZ(r,0,1,0);return n}function iM(){const s=new pr(.09,0);return s.translate(0,.45,0),s}function sM(s){const e=nM(),t=new wn({vertexColors:!0,side:Nn,roughness:1});t.onBeforeCompile=u=>{u.uniforms.time=s,u.vertexShader=u.vertexShader.replace("#include <common>",`#include <common>
uniform float time;`).replace("#include <begin_vertex>",`#include <begin_vertex>
        vec3 ip = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]);
        float sway = sin(time * 1.6 + ip.x * 0.15 + ip.z * 0.11) * 0.12 + sin(time * 3.1 + ip.x * 0.7) * 0.04;
        transformed.x += sway * position.y;
        transformed.z += sway * 0.6 * position.y;`)};const n=[];for(let u=0;u<4e5&&n.length<6e4;u++){const p=(Jt()*2-1)*520,v=(Jt()*2-1)*420;if(yd(p,v)>1.75)continue;const g=Bt(p,v);g<1.2||g>60||Sl(p,v)>.3||Ot(p*.03,v*.03,3)<-.15+Jt()*.2||tM(p,v)||Rd(p,v)<3||n.push([p,g,v])}const i=new ga(e,t,n.length),r=new dt,a=new ci,o=new C,l=new C,c=new Re;n.forEach(([u,p,v],m)=>{a.setFromAxisAngle(new C(0,1,0),Jt()*6.28);const g=.7+Jt()*.8;o.set(g,g*(.8+Jt()*.5),g),l.set(u,p-.05,v),i.setMatrixAt(m,r.compose(l,a,o));const _=.85+Jt()*.3;c.setRGB(_*(.9+Jt()*.25),_,_*.85),i.setColorAt(m,c)}),i.receiveShadow=!0,i.layers.set(1);const h=[15918752,15331058,13083616,15773864],d=new ga(iM(),new wn({roughness:.8}),2500);let f=0;for(let u=0;u<n.length&&f<2500;u+=17){const[p,v,m]=n[u];if(!(Ot(p*.05+3,m*.05,2)<.15))for(let g=0;g<3&&f<2500;g++)l.set(p+(Jt()-.5)*1.5,v,m+(Jt()-.5)*1.5),o.setScalar(.7+Jt()*.6),d.setMatrixAt(f,r.compose(l,a.identity(),o)),d.setColorAt(f,c.set(h[Math.floor(Jt()*h.length)])),f++}return d.count=f,d.layers.set(1),[i,d]}const Kt=2,ii=4096,xi=ii*2/Kt,Rt=64,To=xi/Rt;class rM{constructor(e,t){this.heightAt=e,this.slopeAt=t,this.blocks=new Map,this.blockers=[],this.openers=[]}toTile(e,t){return[Math.floor((e+ii)/Kt),Math.floor((t+ii)/Kt)]}center(e,t){return{x:-ii+(e+.5)*Kt,z:-ii+(t+.5)*Kt}}inside(e,t){return e>=0&&t>=0&&e<xi&&t<xi}#e(e,t){const n=t*To+e;let i=this.blocks.get(n);if(i)return i;i=new Uint8Array(Rt*Rt);const r=-ii+e*Rt*Kt,a=-ii+t*Rt*Kt;for(let c=0;c<Rt;c++)for(let h=0;h<Rt;h++){const d=r+(h+.5)*Kt,f=a+(c+.5)*Kt,u=this.heightAt(d,f);let p=0;u<.4?p=1:this.slopeAt(d,f)>.42&&(p=2),i[c*Rt+h]=p}const o=r+Rt*Kt,l=a+Rt*Kt;for(const c of this.openers)c.x1>=r&&c.x0<=o&&c.z1>=a&&c.z0<=l&&this.#t(i,r,a,c,0);for(const c of this.blockers)c.x1>=r&&c.z1>=a&&c.x0<=o&&c.z0<=l&&this.#t(i,r,a,c,3);return this.blocks.set(n,i),i}#t(e,t,n,i,r){for(let a=0;a<Rt;a++)for(let o=0;o<Rt;o++){const l=t+(o+.5)*Kt,c=n+(a+.5)*Kt;l<i.x0||l>i.x1||c<i.z0||c>i.z1||i.test(l,c)&&(e[a*Rt+o]=r)}}#i(e,t){for(const[n,i]of this.blocks){const r=n%To,a=Math.floor(n/To),o=-ii+r*Rt*Kt,l=-ii+a*Rt*Kt;e.x1>=o&&e.z1>=l&&e.x0<=o+Rt*Kt&&e.z0<=l+Rt*Kt&&this.#t(i,o,l,e,t)}}get(e,t){return this.inside(e,t)?this.#e(e/Rt|0,t/Rt|0)[t%Rt*Rt+e%Rt]:9}set(e,t,n){if(!this.inside(e,t))return;const i=this.#e(e/Rt|0,t/Rt|0);i[t%Rt*Rt+e%Rt]=n}walkable(e,t){return this.get(e,t)===0}addCircle(e,t,n){const i={x0:e-n-1,x1:e+n+1,z0:t-n-1,z1:t+n+1,test:(r,a)=>Math.hypot(r-e,a-t)<=n+.5};return this.blockers.push(i),this.#i(i,3),i}addRect(e,t,n,i,r=0,a=!1){const o=Math.hypot(n,i)/2+1,l=Math.cos(-r),c=Math.sin(-r),h={x0:e-o,x1:e+o,z0:t-o,z1:t+o,test:(d,f)=>{const u=d-e,p=f-t,v=u*l-p*c,m=u*c+p*l;return Math.abs(v)<=n/2+.3&&Math.abs(m)<=i/2+.3}};return a?(this.openers.push(h),this.#i(h,0)):(this.blockers.push(h),this.#i(h,3)),h}blockTile(e,t){const[n,i]=this.toTile(e,t),r=this.get(n,i);return this.set(n,i,3),()=>this.set(n,i,r)}findPath(e,t,n,i,{near:r=0,maxNodes:a=3e4}={}){const o=(g,_)=>r?Math.max(Math.abs(g-n),Math.abs(_-i))<=r&&!(g===n&&_===i&&!this.walkable(n,i)):g===n&&_===i;if(!r&&!this.walkable(n,i)){let g=null,_=1e9;for(let w=1;w<10&&!g;w++)for(let y=-w;y<=w;y++)for(let E=-w;E<=w;E++)if(this.walkable(n+E,i+y)){const T=E*E+y*y;T<_&&(_=T,g=[n+E,i+y])}if(!g)return null;[n,i]=g}if(o(e,t)&&this.walkable(e,t))return[];const l=(g,_)=>_*xi+g,c=new Map,h=new Map,d=new aM,f=(g,_)=>{const w=Math.max(0,Math.abs(g-n)-r),y=Math.max(0,Math.abs(_-i)-r);return Math.max(w,y)+.414*Math.min(w,y)},u=l(e,t);c.set(u,0),d.push(u,f(e,t));let p=0,v=u,m=f(e,t);for(;d.size&&p++<a;){const g=d.pop(),_=g%xi,w=g/xi|0;if(o(_,w))return this.#n(h,g);const y=c.get(g);for(let E=-1;E<=1;E++)for(let T=-1;T<=1;T++){if(!T&&!E)continue;const x=_+T,b=w+E;if(!this.walkable(x,b)||T&&E&&(!this.walkable(_+T,w)||!this.walkable(_,w+E)))continue;const D=l(x,b),R=y+(T&&E?1.414:1);if(R<(c.get(D)??1e9)){c.set(D,R),h.set(D,g);const I=f(x,b);I<m&&(m=I,v=D),d.push(D,R+I)}}}return v===u?null:this.#n(h,v)}#n(e,t){const n=[];for(;e.has(t);)n.push([t%xi,t/xi|0]),t=e.get(t);return n.reverse()}clearLine(e,t,n,i){const r=Math.max(Math.abs(n-e),Math.abs(i-t));for(let a=1;a<r;a++){const o=Math.round(e+(n-e)*a/r),l=Math.round(t+(i-t)*a/r);if(this.get(o,l)===3)return!1}return!0}}class aM{constructor(){this.k=[],this.p=[]}get size(){return this.k.length}push(e,t){const n=this.k,i=this.p;n.push(e),i.push(t);let r=n.length-1;for(;r>0;){const a=r-1>>1;if(i[a]<=i[r])break;[n[a],n[r]]=[n[r],n[a]],[i[a],i[r]]=[i[r],i[a]],r=a}}pop(){const e=this.k,t=this.p,n=e[0],i=e.pop(),r=t.pop();if(e.length){e[0]=i,t[0]=r;let a=0;for(;;){const o=2*a+1,l=o+1;let c=a;if(o<e.length&&t[o]<t[c]&&(c=o),l<e.length&&t[l]<t[c]&&(c=l),c===a)break;[e[c],e[a]]=[e[a],e[c]],[t[c],t[a]]=[t[a],t[c]],a=c}}return n}}const En=(s,e,t,n,i=0)=>{const r=new ut(new oe(s,e,t),new wn({color:n,roughness:.8,flatShading:!0}));return r.position.y=i,r.castShadow=!0,r.receiveShadow=!0,r},ou={skin:14725258,hair:5913122,shirt:3108751,pants:4866104,boots:3811870,hat:0};class pc{constructor(e=ou){this.look={...ou,...e};const t=this.look,n=new Qe,i=new Qe;n.add(i),this.root=n,this.body=i,this.hips=new Qe,this.hips.position.y=.95,i.add(this.hips);const r=En(.62,.72,.36,t.shirt,.38);this.hips.add(r);const a=En(.64,.1,.38,2760728,.04);this.hips.add(a),this.torso=r,this.neck=new Qe,this.neck.position.y=.78,this.hips.add(this.neck);const o=En(.42,.44,.42,t.skin,.24);this.neck.add(o);const l=En(.46,.16,.46,t.hair,.47);this.neck.add(l);const c=En(.46,.3,.1,t.hair,.3);c.position.z=-.19,this.neck.add(c);for(const h of[-1,1]){const d=En(.06,.07,.02,1972760,.27);d.position.set(h*.1,.27,.215),this.neck.add(d)}this.headParts=[o,l,c],this.parts={head:o,hair:l,back:c,torso:r,belt:a},this.arms=[];for(const h of[-1,1]){const d=new Qe;d.position.set(h*.41,.66,0),this.hips.add(d);const f=En(.19,.4,.2,t.shirt,-.18);d.add(f);const u=new Qe;u.position.y=-.38,d.add(u);const p=En(.17,.36,.18,t.shirt,-.16);u.add(p);const v=En(.15,.13,.15,t.skin,-.38);u.add(v);const m=new Qe;m.position.y=-.4,u.add(m),this.arms.push({sh:d,el:u,grip:m,upper:f,lower:p,hand:v})}this.legs=[];for(const h of[-1,1]){const d=new Qe;d.position.set(h*.16,0,0),this.hips.add(d);const f=En(.24,.46,.26,t.pants,-.22);d.add(f);const u=new Qe;u.position.y=-.44,d.add(u);const p=En(.22,.4,.24,t.pants,-.18);u.add(p);const v=En(.24,.14,.34,t.boots,-.42);v.position.z=.04,u.add(v),this.legs.push({hp:d,kn:u,thigh:f,shin:p,boot:v})}this.toolSlot=this.arms[1].grip,this.state="idle",this.phase=0,this.tool=null}setGear(e){for(const c of this.gearMeshes||[])c.parent.remove(c);this.gearMeshes=[];const t=this.look,n=c=>new wn({color:new Re(c.color??8947848).multiplyScalar(c.metal?.78:.9),roughness:c.metal?.5:.85,metalness:c.metal?.45:0,flatShading:!0}),i=(c,h,d,f,u,p,v,m)=>{const g=new ut(new oe(h,d,f),n(u));return g.position.set(p,v,m),g.castShadow=!0,c.add(g),this.gearMeshes.push(g),g},r=(c,h,d=1)=>c.material.color.setHex(h??8947848).multiplyScalar(d),{head:a,hair:o,back:l}=this.parts;o.visible=l.visible=!e.head,e.head&&(e.head.metal?(i(this.neck,.5,.34,.5,e.head,0,.42,-.01),i(this.neck,.08,.2,.06,e.head,0,.3,.24),i(this.neck,.34,.05,.04,{color:1381653},0,.34,.25),i(this.neck,.52,.26,.1,e.head,0,.28,-.22)):(i(this.neck,.5,.3,.5,e.head,0,.44,-.02),i(this.neck,.5,.36,.12,e.head,0,.26,-.22))),r(this.torso,e.body?e.body.color:t.shirt,e.body?.metal?.78:1),e.body&&i(this.hips,.66,.08,.4,{color:new Re(e.body.color??8947848).multiplyScalar(.55).getHex(),metal:e.body.metal},0,.7,0);for(const c of this.arms)r(c.upper,e.body?e.body.color:t.shirt),r(c.lower,t.shirt),r(c.hand,e.hands?e.hands.color:t.skin);if(e.body){if(this.torso.material.metalness=e.body.metal?.45:0,this.torso.material.roughness=e.body.metal?.5:.85,e.body.metal)for(const c of[-1,1])i(this.hips,.26,.14,.3,e.body,c*.42,.72,0)}else this.torso.material.metalness=0,this.torso.material.roughness=.8;for(const c of this.legs){r(c.thigh,e.legs?e.legs.color:t.pants,e.legs?.metal?.78:1),r(c.shin,e.legs?e.legs.color:t.pants,e.legs?.metal?.78:1),r(c.boot,e.feet?e.feet.color:t.boots);for(const h of[c.thigh,c.shin])h.material.metalness=e.legs?.metal?.45:0,h.material.roughness=e.legs?.metal?.5:.8}if(e.shield){const c=i(this.arms[0].el,.08,.62,.52,e.shield,-.14,-.2,.05);i(c,.04,.16,.16,{color:2763306,metal:!0},-.05,0,0)}}setTool(e){this.tool&&this.toolSlot.remove(this.tool),this.tool=e,e&&this.toolSlot.add(e)}update(e){const t=this.state,n=t==="run"?11:t==="walk"?8:5;this.phase+=e*n;const i=this.phase,[r,a]=this.arms,[o,l]=this.legs,c=h=>h.rotation.set(0,0,0);if([r.sh,a.sh,r.el,a.el,o.hp,l.hp,o.kn,l.kn,this.hips,this.neck].forEach(c),this.hips.position.y=.95,this.body.rotation.x=0,t==="walk"||t==="run"){const h=t==="run"?.85:.6;o.hp.rotation.x=Math.sin(i)*h,l.hp.rotation.x=-Math.sin(i)*h,o.kn.rotation.x=Math.max(0,-Math.sin(i-.6))*h*1.2,l.kn.rotation.x=Math.max(0,Math.sin(i-.6))*h*1.2,r.sh.rotation.x=-Math.sin(i)*h*.8,a.sh.rotation.x=Math.sin(i)*h*.8,r.el.rotation.x=-.3,a.el.rotation.x=-.3,this.hips.position.y=.95+Math.abs(Math.cos(i))*.05,t==="run"&&(this.body.rotation.x=.12)}else if(t==="chop"||t==="mine"||t==="attack"){const h=t==="attack"?1.2:1.8,d=this.phase/n%h/h,f=d<.72?Math.sin(d/.72*Math.PI/2):1-Math.min(1,(d-.72)/.12);a.sh.rotation.x=-2.6*f+.45*(1-f)*(d>.72?1:0),a.el.rotation.x=-.7*f,r.sh.rotation.x=a.sh.rotation.x*(t==="attack"?.2:.85),r.el.rotation.x=-.5,r.sh.rotation.z=.2,this.hips.rotation.x=d>.72&&d<.9?.12:0,t==="mine"&&(this.body.rotation.x=.08),o.hp.rotation.x=.25,l.hp.rotation.x=-.2,l.kn.rotation.x=.2,this.strikePhase=d}else t==="fish"?(a.sh.rotation.x=-1+Math.sin(i*.4)*.05,a.el.rotation.x=-.5,r.sh.rotation.x=-.8,r.el.rotation.x=-.6,r.sh.rotation.z=-.3):t==="cook"?(o.hp.rotation.x=-1.4,o.kn.rotation.x=1.6,l.hp.rotation.x=-.2,l.kn.rotation.x=1.9,this.hips.position.y=.6,a.sh.rotation.x=-.9+Math.sin(i*.6)*.15,a.el.rotation.x=-.4,r.sh.rotation.x=-.6):t==="dead"?(this.body.rotation.x=-Math.PI/2,this.hips.position.y=.25):(this.hips.position.y=.95+Math.sin(i*.4)*.012,r.sh.rotation.z=.06,a.sh.rotation.z=-.06);r.sh.rotation.z=r.sh.rotation.z||.05,a.sh.rotation.z=a.sh.rotation.z||-.05}}class oM{constructor(e,t){this.camera=e,this.heightAt=t,this.yaw=.6,this.pitch=.86,this.dist=24,this.minDist=7,this.maxDist=70,this.target=new C,this.smoothTarget=new C,this.first=!0}rotate(e,t){this.yaw-=e*.006,this.pitch=Mi.clamp(this.pitch+t*.004,.18,1.35)}zoom(e){this.dist=Mi.clamp(this.dist*e,this.minDist,this.maxDist)}update(e,t){this.target.set(e.x,e.y+1.4,e.z),this.first&&(this.smoothTarget.copy(this.target),this.first=!1),this.smoothTarget.lerp(this.target,1-Math.exp(-t*10));const n=this.smoothTarget,i=Math.cos(this.pitch),r=Math.sin(this.pitch),a=n.x+Math.sin(this.yaw)*i*this.dist,o=n.z+Math.cos(this.yaw)*i*this.dist;let l=n.y+r*this.dist;const c=this.heightAt(a,o);l=Math.max(l,Math.max(c,0)+1.5),this.camera.position.set(a,l,o),this.camera.lookAt(n)}}class lM{constructor(e,{onTap:t,onLongPress:n,onDrag:i,onZoom:r}){this.pointers=new Map,this.el=e;let a=null,o=!1,l=0,c=null;const h=()=>{const[f,u]=[...this.pointers.values()];return Math.hypot(f.x-u.x,f.y-u.y)};e.addEventListener("pointerdown",f=>{e.setPointerCapture?.(f.pointerId),this.pointers.set(f.pointerId,{x:f.clientX,y:f.clientY}),this.pointers.size===1?(a={x:f.clientX,y:f.clientY,t:performance.now(),button:f.button},o=!1,clearTimeout(c),c=setTimeout(()=>{!o&&a&&(n?.(a.x,a.y),a=null)},480)):this.pointers.size===2&&(l=h(),o=!0,clearTimeout(c))}),e.addEventListener("pointermove",f=>{const u=this.pointers.get(f.pointerId);if(!u)return;const p=f.clientX-u.x,v=f.clientY-u.y;if(u.x=f.clientX,u.y=f.clientY,this.pointers.size===2){const m=h();l>0&&r?.(l/m),l=m;return}a&&Math.hypot(f.clientX-a.x,f.clientY-a.y)>9&&(o=!0,clearTimeout(c)),o&&i?.(p,v)});const d=f=>{const u=this.pointers.delete(f.pointerId);clearTimeout(c),u&&(this.pointers.size===0&&a&&!o&&(a.button===2?n?.(a.x,a.y):t?.(a.x,a.y)),this.pointers.size===0&&(a=null))};e.addEventListener("pointerup",d),e.addEventListener("pointercancel",f=>{this.pointers.delete(f.pointerId),a=null,clearTimeout(c)}),e.addEventListener("contextmenu",f=>f.preventDefault()),e.addEventListener("wheel",f=>{f.preventDefault(),r?.(Math.exp(f.deltaY*.001))},{passive:!1})}}function Ll(s,e,t){const n=new Gu;n.moveTo(-s/2-.4,0),n.lineTo(0,t),n.lineTo(s/2+.4,0),n.lineTo(-s/2-.4,0);const i=new ic(n,{depth:e+.8,bevelEnabled:!1});return i.translate(0,0,-(e+.8)/2),i}const In=s=>s.traverse(e=>{e.isMesh&&(e.castShadow=!0,e.receiveShadow=!0)}),Xe=(s,e,t=[0,0,0],n)=>{const i=new ut(s,Wn(e,n));return i.position.set(...t),i},mc=new wn({color:16767392,emissive:16757854,emissiveIntensity:.15,roughness:.4}),Ld=new wn({color:2831936,emissive:16757854,emissiveIntensity:0,roughness:.2}),lu=[13122122,15253568,15261936,10115784];function os({w:s=6,d:e=8,h:t=3.2,wall:n=7031346,roof:i=4012342,trim:r=15327176,logs:a=!0,sign:o=null,shutter:l=3824202,flowers:c=!0}={}){const h=new Qe;if(h.add(Xe(new oe(s+.4,.8,e+.4),7301730,[0,.05,0])),h.add(Xe(new oe(s,t,e),n,[0,t/2+.4,0])),a)for(let f=.8;f<t+.2;f+=.42)h.add(Xe(new oe(s+.12,.08,e+.12),5125411,[0,f,0]));h.add(Xe(Ll(s,e,t*.75),i,[0,t+.4,0],{rough:.7})),h.add(Xe(Ll(s-.9,e-.1,t*.7-.3),r,[0,t+.4,0])),h.add(Xe(new oe(.7,2.2,.7),8090731,[s*.25,t+1.6,-e*.2])),h.add(Xe(new oe(1.1,2,.1),3811355,[0,1.4,e/2+.03])),h.add(Xe(new oe(1.5,2.35,.12),r,[0,1.55,e/2+.01])),h.add(Xe(new oe(1.6,.25,.9),8090731,[0,.5,e/2+.55]));{const f=new ut(new oe(.22,.3,.22),mc);f.position.set(.95,2.45,e/2+.2),h.add(f)}const d=(f,u,p,v)=>{const m=new Qe;m.position.set(f,u,p),m.rotation.y=v;const g=new ut(new oe(1,.9,.1),Ld);m.add(g),m.add(Xe(new oe(1.2,.1,.16),r,[0,.5,0])),m.add(Xe(new oe(1.25,.12,.22),r,[0,-.5,.03])),m.add(Xe(new oe(.08,.9,.14),r,[0,0,.02]));for(const _ of[-1,1])m.add(Xe(new oe(.45,.95,.06),l,[_*.75,0,.06]));if(c){m.add(Xe(new oe(1.1,.22,.3),6965802,[0,-.68,.18]));for(let _=0;_<4;_++)m.add(Xe(new oe(.2,.16,.2),lu[(_+Math.round(f*3))%lu.length],[-.36+_*.24,-.5,.18]))}h.add(m)};for(const f of[-1,1])d(f*(s/2+.04),2.1,0,f*Math.PI/2),d(f*s*.3,2.1,e/2+.04,0);d(0,2.1,-e/2-.04,Math.PI);for(const[f,u]of[[-s/2,-e/2],[s/2,-e/2],[-s/2,e/2],[s/2,e/2]])h.add(Xe(new oe(.32,t,.32),5125411,[f,t/2+.4,u]));return h.add(Xe(new oe(.9,.25,.9),5919820,[s*.25,t+2.8,-e*.2])),o&&(h.add(Xe(new oe(.08,.08,1.2),3811866,[s*.3,3,e/2+.6])),h.add(Xe(new oe(.9,.6,.06),o,[s*.3,2.6,e/2+1.1]))),In(h),{group:h,w:s+.6,d:e+.6}}function Dd(s){switch(s.type){case"cabin":return os({wall:s.wall,roof:s.roof,shutter:[3824202,8010282,3033706,5917226][Math.abs(Math.round(s.x+s.z))%4]});case"inn":return os({w:10,d:12,h:4.4,wall:8016438,roof:5974821,sign:13148224});case"bank":{const e=os({w:8,d:9,h:4.2,wall:14209216,roof:3095114,logs:!1,sign:15253568});for(const t of[-1,1])e.group.add(Xe(new Ye(.28,.32,4.2,8),15261904,[t*2.8,2.5,4.9]));return In(e.group),e}case"shop":return os({w:6,d:7,wall:9071170,roof:3824186,sign:4885066});case"smithy":{const e=new Qe;e.add(Xe(new oe(9,.6,7),7301730,[0,0,0]));for(const[t,n]of[[-4,-3],[4,-3],[-4,3],[4,3]])e.add(Xe(new oe(.4,4,.4),5125411,[t,2,n]));return e.add(Xe(Ll(9,7,2.2),4867136,[0,4,0])),e.add(Xe(new oe(9,3,.3),6971994,[0,1.8,-3.4])),In(e),{group:e,w:9,d:7,open:!0}}case"chapel":{const e=os({w:7,d:12,h:4.6,wall:14077888,roof:4865850,logs:!1});e.group.add(Xe(new oe(2.6,9,2.6),14077888,[0,4.9,6.2]));const t=Xe(new rn(2.1,6,4),4865850,[0,12.4,6.2],{rough:.6});return t.rotation.y=Math.PI/4,e.group.add(t),In(e.group),{group:e.group,w:7.6,d:15}}case"mill":{const e=new Qe;e.add(Xe(new Ye(3.2,4,9,8),14209216,[0,4.5,0])),e.add(Xe(new rn(4,3.5,8),5974821,[0,10.7,0]));const t=new Qe;t.position.set(0,8.5,4.2);for(let n=0;n<4;n++){const i=Xe(new oe(1.4,7,.1),15261903,[0,3.6,0]),r=new Qe;r.rotation.z=n*Math.PI/2,r.add(i),t.add(r)}return e.add(t),e.userData.spin=t,In(e),{group:e,w:8,d:8}}case"tower":case"lighthouse":{const e=new Qe,t=s.type==="lighthouse";if(e.add(Xe(new Ye(2.2,3,t?16:12,10),t?15789280:9077368,[0,t?8:6,0])),t)for(let n=3;n<16;n+=5)e.add(Xe(new Ye(2.6-n*.03,2.6-n*.03,1.4,10),11549226,[0,n,0]));if(e.add(Xe(new Ye(2.4,2.4,2.4,10),t?16771232:6971994,[0,(t?16:12)+1.2,0],t?{emissive:1.5}:{})),e.add(Xe(new rn(2.8,2.5,10),3815994,[0,(t?16:12)+3.6,0])),t){const n=new lr(16769184,30,80,1.5);n.position.y=17.2,e.add(n)}return In(e),{group:e,w:6,d:6}}case"hut":{const e=new Qe;for(const[t,n]of[[-2,-2],[2,-2],[-2,2],[2,2]])e.add(Xe(new Ye(.15,.15,2.4,5),4864554,[t,.2,n]));return e.add(Xe(new oe(5,.3,5),5917236,[0,1.3,0])),e.add(Xe(new oe(4.2,2.4,4.2),6969914,[0,2.6,0])),e.add(Xe(new rn(3.8,2.6,4),9079370,[0,5.1,0])).rotation.y=Math.PI/4,In(e),{group:e,w:5,d:5}}case"tent":{const e=new Qe,t=Xe(new rn(2.8,3.2,6),s.color||13154458,[0,1.6,0]);return e.add(t),e.add(Xe(new oe(1,1.6,.1),3811866,[0,.8,2.3])),In(e),{group:e,w:5,d:5}}case"dock":{const e=new Qe,t=s.len||24;e.add(Xe(new oe(3,.25,t),9071692,[0,1.25,-t/2]));for(let n=0;n<=t;n+=4)for(const i of[-1.4,1.4])e.add(Xe(new Ye(.16,.16,5,6),5915440,[i,-1.1,-n]));return In(e),{group:e,w:3,d:t,dock:!0}}case"fort":{const e=new Qe,t=46;for(const[n,i,r,a]of[[0,-t/2,t,2],[0,t/2,t,2],[-t/2,0,2,t],[t/2,0,2,t]])i===t/2?(e.add(Xe(new oe(t/2-4,7,2),3814964,[-t/4-2,3.5,i])),e.add(Xe(new oe(t/2-4,7,2),3814964,[t/4+2,3.5,i]))):e.add(Xe(new oe(r,7,a),3814964,[n,3.5,i]));for(const[n,i]of[[-t/2,-t/2],[t/2,-t/2],[-t/2,t/2],[t/2,t/2]])e.add(Xe(new Ye(3,3.4,11,8),3025448,[n,5.5,i]));return In(e),{group:e,w:0,d:0,walls:t}}case"ruin":{const e=new Qe;for(let t=0;t<8;t++){const n=t/8*Math.PI*2,i=2+t*37%5;e.add(Xe(new oe(1.2,i,1.2),s.name?2761248:11565642,[Math.cos(n)*9,i/2,Math.sin(n)*9]))}return e.add(Xe(new Ye(4,4.4,.6,8),s.name?2761248:12094042,[0,.3,0])),In(e),{group:e,w:0,d:0}}}return os({})}const cM=Object.freeze(Object.defineProperty({__proto__:null,buildingModel:Dd,lampMat:mc,windowMat:Ld},Symbol.toStringTag,{value:"Module"})),Ii=6965804,Bs=4074524,hM=9078140,Hs=3026480,xt=(s,e,t)=>new oe(s,e,t),Mn=(s,e,t,n=8)=>new Ye(s,e,t,n);function qe(s,e,t,n,i,r,a=0,o){s.push({geo:e,color:t,opts:o,x:n,y:i,z:r,ry:a})}const uM={barrel(s,e){qe(s,Mn(.42,.38,1,10),e()<.5?8016944:6964774,0,.5,0);for(const t of[.18,.82])qe(s,Mn(.44,.44,.07,10),Hs,0,t,0,0,{metal:.5,rough:.5})},crate(s,e){const t=.7+e()*.3;qe(s,xt(t,t,t),9071168,0,t/2,0),qe(s,xt(t+.04,.1,t+.04),Bs,0,t*.5,0),e()<.5&&qe(s,xt(t*.8,t*.8,t*.8),10123850,.1,t+t*.4,.05,.4)},woodpile(s,e){for(let t=0;t<9;t++){const n=Math.floor(t/3),i=t%3,r=Mn(.16,.16,1.6,6);r.rotateZ(Math.PI/2),qe(s,r,t%2?9071176:8018488,0,.17+n*.3,(i-1)*.34+n%2*.17)}},lamp(s){qe(s,Mn(.09,.12,3.2,6),Hs,0,1.6,0,0,{metal:.4,rough:.6}),qe(s,xt(.7,.06,.06),Hs,.3,3.1,0,0,{metal:.4,rough:.6}),qe(s,xt(.34,.42,.34),"lamp",.55,2.75,0),qe(s,Mn(.02,.3,.18,4),Hs,.55,3.05,0,Math.PI/4,{metal:.4,rough:.6})},well(s){qe(s,Mn(1.3,1.4,.9,12),hM,0,.45,0,0,{rough:.9}),qe(s,Mn(1,1,.1,12),1849924,0,.82,0,0,{rough:.1});for(const t of[-1.15,1.15])qe(s,xt(.18,2.4,.18),Ii,t,1.6,0);qe(s,Mn(.12,.12,2.4,6).rotateZ(Math.PI/2),Bs,0,2.4,0);const e=Mn(0,1.8,1,4);qe(s,e,5974821,0,3.2,0,Math.PI/4),qe(s,xt(.4,.4,.4),6965802,0,1.6,0)},stall(s,e){const t=[11024942,3037834,13146666,3832394,15261900][Math.floor(e()*5)];for(const[r,a]of[[-1.4,-.9],[1.4,-.9],[-1.4,.9],[1.4,.9]])qe(s,xt(.14,2.5,.14),Ii,r,1.25,a);qe(s,xt(3,.12,1.9),9071168,0,.95,0),qe(s,xt(2.9,.9,.08),8018486,0,.5,.92);const n=xt(3.4,.08,2.4);n.rotateX(-.22),qe(s,n,t,0,2.6,.1);const i=[13123626,15249456,6986298,14207136,9067066];for(let r=0;r<5;r++)qe(s,xt(.38,.3,.38),i[Math.floor(e()*i.length)],-1.1+r*.55,1.16,-.2+r%2*.4)},bench(s){qe(s,xt(1.8,.1,.5),8018486,0,.5,0),qe(s,xt(1.8,.45,.08),8018486,0,.82,-.22);for(const e of[-.75,.75])qe(s,xt(.1,.5,.45),Bs,e,.25,0)},cart(s){qe(s,xt(1.6,.6,2.6),8018486,0,1,0),qe(s,xt(1.7,.1,2.7),Bs,0,.7,0);for(const e of[-.95,.95]){const t=Mn(.6,.6,.12,12);t.rotateZ(Math.PI/2),qe(s,t,Bs,e,.6,.3)}qe(s,xt(.1,.1,2.2),Ii,-.4,.75,2.2),qe(s,xt(.1,.1,2.2),Ii,.4,.75,2.2),qe(s,xt(1.3,.4,1),13148240,0,1.45,-.4)},hay(s,e){const t=Mn(.75,.75,1.2,12);t.rotateZ(Math.PI/2),qe(s,t,e()<.5?13674576:12622404,0,.75,0)},oreCart(s){qe(s,xt(1.2,.7,1.6),4867136,0,.75,0,0,{metal:.3,rough:.6}),qe(s,xt(1,.3,1.4),5913130,0,1.1,0);for(const e of[-.55,.55])for(const t of[-.5,.5]){const n=Mn(.22,.22,.1,8);n.rotateZ(Math.PI/2),qe(s,n,Hs,e,.25,t)}},nets(s){for(const e of[-1,1])qe(s,xt(.12,2,.12),Ii,e,1,0);qe(s,xt(2.2,.08,.08),Ii,0,1.95,0),qe(s,xt(1.9,1.5,.04),9079402,0,1.2,0,0,{rough:1})},sign(s){qe(s,xt(.14,2.2,.14),Ii,0,1.1,0),qe(s,xt(1.3,.32,.06),10123850,.4,1.8,0),qe(s,xt(1.1,.28,.06),10123850,-.3,1.35,0,.5)},flowers(s,e){const t=[13122122,15253568,15261936,10115784,15235642];for(let n=0;n<7;n++){const i=(e()-.5)*1.6,r=(e()-.5)*1.6;qe(s,Mn(.02,.02,.4,3),3828266,i,.2,r),qe(s,xt(.18,.12,.18),t[Math.floor(e()*t.length)],i,.44,r)}}};function dM(s,e,t,n){const i=[4880938,6982186,9071146][Math.floor(e()*3)];for(let r=0;r<Math.floor(n/.9);r++){qe(s,xt(t-1.2,.22,.45),5914672,0,.11,-n/2+.8+r*.9,0,{rough:1});for(let a=0;a<Math.floor((t-1.4)/.7);a++)qe(s,xt(.32,.35,.32),i,-t/2+1+a*.7,.38,-n/2+.8+r*.9)}fM(s,t,n)}function fM(s,e,t){const n=[[0,-t/2,e,0],[0,t/2,e,0],[-e/2,0,t,Math.PI/2],[e/2,0,t,Math.PI/2]];for(const[i,r,a,o]of n){const l=Math.max(2,Math.round(a/1.6));for(let c=0;c<=l;c++){const h=-a/2+a*c/l;qe(s,xt(.12,1,.12),9072720,i+(o?0:h),.5,r+(o?h:0))}for(const c of[.45,.85])qe(s,xt(a,.08,.06),10125408,i,c,r,o)}}const pM={cabin:6,inn:8.5,bank:7,shop:5.5,smithy:6.5,chapel:8.5,mill:5.5,tower:4,lighthouse:4,hut:4,tent:3.5,fort:0,ruin:10},cu={brookhollow:{extra:["barrel","crate","woodpile","flowers","bench"],stalls:2,gardens:3},harlow:{extra:["hay","hay","cart","barrel","crate","flowers"],stalls:5,gardens:5},cragholt:{extra:["oreCart","crate","woodpile","barrel"],stalls:1,gardens:0},gullport:{extra:["nets","barrel","crate","crate","barrel"],stalls:3,gardens:1},mirewatch:{extra:["barrel","woodpile","crate"],stalls:1,gardens:1},dustwell:{extra:["crate","barrel","cart"],stalls:3,gardens:0},emberwatch:{extra:["crate","barrel","oreCart"],stalls:0,gardens:0}};function mM(s,e,t){const n=new Qe;for(const i of e){const r=cu[i.id]||cu.brookhollow,a=Gi(Math.round(i.x*7+i.z*13)),o=[],l=t.filter(u=>Math.hypot(u.x-i.x,u.z-i.z)<160&&u.type!=="dock").map(u=>({x:u.x,z:u.z,r:pM[u.type]||6}));for(const u of s.list)u.kind!=="building"&&Math.hypot(u.x-i.x,u.z-i.z)<160&&l.push({x:u.x,z:u.z,r:2.5});const c=(u,p,v)=>l.every(m=>Math.hypot(m.x-u,m.z-p)>m.r+v),h=(u,p,v,m,g=1.2,_)=>{const w=Math.max(.8,(_?.w||g||1)*.6);if(!c(p,v,w)||bd(p,v)||Bt(p,v)<1.2)return!1;l.push({x:p,z:v,r:w});const y=[];u==="garden"?dM(y,a,_.w,_.d):uM[u](y,a);const E=Bt(p,v)-.05,T=Math.cos(m),x=Math.sin(m);for(const b of y)o.push({...b,x:p+b.x*T+b.z*x,z:v-b.x*x+b.z*T,y:E+b.y,ry:m+b.ry});return g&&s.g.grid.addRect(p,v,_?.w||g,_?.d||g,m),s.reserved.push({x:p,z:v,r:Math.max(2,(_?.w||g)*.7)}),!0};for(let u=0;u<12&&!h("well",i.x+(a()-.5)*14,i.z+(a()-.5)*14,a()*6,2.8);u++);let d=0;for(let u=0;u<60&&d<r.stalls;u++){const p=a()*Math.PI*2,v=10+a()*16,m=i.x+Math.cos(p)*v,g=i.z+Math.sin(p)*v;h("stall",m,g,Math.atan2(i.x-m,i.z-g),3.2)&&d++}for(let u=0;u<14;u++){const p=u/14*Math.PI*2+a()*.2,v=18+a()*22;h("lamp",i.x+Math.cos(p)*v,i.z+Math.sin(p)*v,a()*6,.5)}for(const u of t){if(Math.hypot(u.x-i.x,u.z-i.z)>120||["dock","fort","ruin","tent"].includes(u.type))continue;const p=2+Math.floor(a()*3);for(let v=0;v<p;v++){const m=(u.rot||0)+(a()-.5)*Math.PI*1.6,g=7+a()*4,_=r.extra[Math.floor(a()*r.extra.length)];h(_,u.x+Math.sin(m)*g,u.z+Math.cos(m)*g,a()*6,_==="flowers"?0:1.2)}}let f=0;for(const u of t){if(f>=r.gardens)break;if(u.type!=="cabin"||Math.hypot(u.x-i.x,u.z-i.z)>120)continue;const p=u.rot||0,v=a()<.5?-1:1,m=u.x+Math.cos(p)*v*9.5,g=u.z-Math.sin(p)*v*9.5;h("garden",m,g,p,0,{w:6,d:7})&&f++}for(let u=0;u<4;u++){const p=a()*Math.PI*2;h(u%2?"bench":"flowers",i.x+Math.cos(p)*6,i.z+Math.sin(p)*6,p,u%2?1:0)}h("sign",i.x+34,i.z+4,a()*6,.4),n.add(gM(o))}return n}function gM(s){const e=new Map,t=new dt,n=new ci,i=new $n,r=new C(1,1,1);for(const o of s){const l=o.color==="lamp"?mc:Wn(o.color,o.opts);let c=o.geo.index?o.geo.toNonIndexed():o.geo.clone();c.deleteAttribute("uv"),n.setFromEuler(i.set(0,o.ry,0)),c.applyMatrix4(t.compose(new C(o.x,o.y,o.z),n,r)),e.has(l)||e.set(l,[]),e.get(l).push(c)}const a=new Qe;for(const[o,l]of e){const c=new ut(Ti(l),o);c.castShadow=!0,c.receiveShadow=!0,a.add(c)}return a}const gt=(s,e,t,n,i,r,a)=>{const o=new ut(new oe(e,t,n),Wn(i,a));return o.position.set(...r),o.castShadow=!0,s.add(o),o};function xM(s){const e=s.color;if(s.look==="human"||s.look==="knight"){const o=new pc({shirt:e,pants:s.look==="knight"?2761248:3813416,hair:2759184,skin:s.look==="knight"?3814452:14198914});return{root:o.root,character:o,height:2.1}}const t=new Qe,n=new Qe;t.add(n);const i=[],r=(o,l,c,h,d)=>{gt(n,l,c,o,e,[0,h+c/2,0]);const f=gt(n,d[0],d[1],d[2],e,[0,h+c*.7,o/2+d[2]/2-.05]);for(const[u,p]of[[-1,1],[1,1],[-1,-1],[1,-1]]){const v=new Qe;v.position.set(u*l*.32,h,p*o*.36),n.add(v),gt(v,l*.22,h,l*.22,e,[0,-h/2,0],{}).material=Wn(new Re(e).multiplyScalar(.8).getHex()),i.push(v)}return f};let a=1;switch(s.look){case"toad":{gt(n,.6,.35,.6,e,[0,.2,0]);for(const o of[-1,1])gt(n,.1,.1,.05,1710618,[o*.15,.38,.28]);a=.5;break}case"hare":{r(.6,.35,.35,.18,[.25,.25,.25]);for(const o of[-1,1])gt(n,.06,.3,.06,e,[o*.07,.75,.38]);a=.8;break}case"boar":{r(1.3,.75,.7,.45,[.5,.45,.45]),gt(n,.05,.16,.05,15261904,[.15,.75,1.05]),gt(n,.05,.16,.05,15261904,[-.15,.75,1.05]),a=1.3;break}case"wolf":{r(1.4,.55,.55,.7,[.42,.42,.55]),gt(n,.12,.12,.7,e,[0,1.1,-.95]).rotation.x=-.5;for(const o of[-1,1])gt(n,.1,.18,.06,e,[o*.13,1.45,.9]);a=1.5;break}case"crab":{gt(n,1,.35,.75,e,[0,.4,0]);for(const o of[-1,1]){gt(n,.3,.2,.3,e,[o*.65,.5,.45]);for(let l=0;l<3;l++)gt(n,.5,.06,.06,e,[o*.6,.2,-.2+l*.2])}a=.8;break}case"troll":case"golem":{const o=s.look==="golem";gt(n,1.6,1.8,1,e,[0,2.2,0],o?{rough:1}:{}),gt(n,.8,.7,.8,e,[0,3.4,.2]);for(const l of[-1,1]){gt(n,.5,1.6,.5,e,[l*1.1,1.8,0]);const c=new Qe;c.position.set(l*.45,1.3,0),n.add(c),gt(c,.55,1.3,.55,e,[0,-.65,0]),i.push(c)}gt(n,.12,.12,.05,o?9105663:16730666,[.18,3.5,.61],{emissive:2}),gt(n,.12,.12,.05,o?9105663:16730666,[-.18,3.5,.61],{emissive:2}),a=4;break}case"lurker":{r(2.2,1,.6,.4,[.8,.4,.9]),gt(n,.3,.2,1.4,e,[0,.6,-1.6]),a=1.4;break}case"scorpion":{gt(n,.9,.4,1.4,e,[0,.45,0]);const o=new Qe;o.position.set(0,.6,-.7),n.add(o);for(let l=0;l<4;l++)gt(o,.25,.25,.35,e,[0,l*.3,-l*.12]);gt(o,.12,.3,.12,1710618,[0,1.3,.1]);for(const l of[-1,1]){gt(n,.25,.2,.6,e,[l*.55,.5,.9]);for(let c=0;c<3;c++)gt(n,.6,.07,.07,e,[l*.6,.25,-.4+c*.35])}a=1.6;break}case"tyrant":{gt(n,2.2,2.6,1.4,e,[0,3.2,0],{metal:.5,rough:.5}),gt(n,1,1,1,e,[0,5,.1]);for(let l=0;l<5;l++)gt(n,.15,.6,.15,16738858,[-.4+l*.2,5.8,.1],{emissive:2});for(const l of[-1,1]){gt(n,.7,2.4,.7,e,[l*1.5,2.8,0]);const c=new Qe;c.position.set(l*.6,1.9,0),n.add(c),gt(c,.8,1.9,.8,e,[0,-.95,0]),i.push(c)}gt(n,.2,3.5,.2,2761760,[1.6,2.5,.8]),gt(n,.5,1,.1,16734762,[1.6,4.6,.8],{emissive:1.5});const o=new lr(16734762,20,25,2);o.position.y=5,t.add(o),a=6.5;break}default:gt(n,.6,.6,.6,e,[0,.3,0])}return s.scale&&t.scale.setScalar(s.scale),{root:t,body:n,legs:i,height:a*(s.scale||1)}}function hu(s,e,t){if(s.character){s.character.state=e,s.character.update(1/60);return}const n=e==="walk";s.legs?.forEach((i,r)=>{i.rotation.x=n?Math.sin(t*9+(r%2?Math.PI:0)+(r>1?Math.PI:0))*.5:0}),s.body&&(s.body.position.y=n?Math.abs(Math.sin(t*9))*.05:0,s.body.rotation.x=e==="attack"?Math.max(0,Math.sin(t*6))*-.25:0,e==="dead"?(s.body.rotation.z=Math.PI/2,s.body.position.y=.2):s.body.rotation.z=0)}class vM{constructor(e){this.g=e,this.list=[],this.monsters=[],this.npcs=[],this.root=new Qe,e.stage.scene.add(this.root),this.reserved=[]}build(){const e=Gi(99);for(const t of _a){const n=Dd(t),i=this.#e(t.x,t.z,n.w,n.d,t.rot);n.group.position.set(t.x,t.type==="dock"?0:i-.25,t.z),n.group.rotation.y=t.rot||0,this.root.add(n.group);const r={kind:"building",def:t,obj:n.group,x:t.x,z:t.z,name:t.name||null};if(n.dock){const a=t.len||24,o=Math.cos(t.rot||0),l=Math.sin(t.rot||0),c=t.x-l*a/2,h=t.z-o*a/2;this.g.grid.addRect(c,h,3,a,t.rot||0,!0),r.deck=1.4,r.dockRect={cx:c,cz:h,len:a,rot:t.rot||0},this.docks=this.docks||[],this.docks.push(r)}else if(n.walls){const a=n.walls;for(const[o,l,c,h]of[[0,-a/2,a,3],[-a/2,0,3,a],[a/2,0,3,a],[-a/4-2,a/2,a/2-4,3],[a/4+2,a/2,a/2-4,3]]){const d=Math.cos(t.rot),f=Math.sin(t.rot);this.g.grid.addRect(t.x+o*d+l*f,t.z-o*f+l*d,c,h,t.rot)}}else n.w&&this.g.grid.addRect(t.x,t.z,n.w,n.d,t.rot||0);if(this.reserved.push({x:t.x,z:t.z,r:Math.max(n.w,n.d,8)*.8+6}),n.group.userData.spin&&(this.spinners=[...this.spinners||[],n.group.userData.spin]),t.range){const a=Math.cos(t.rot),o=Math.sin(t.rot);this.#t("range",t.x+o*9+a*3,t.z+a*9-o*3)}t.locked&&(r.locked=t.locked),this.list.push(r)}for(const t of u_)this.#t(t.kind,t.x,t.z);this.root.add(mM(this,gr,_a));for(const t of md){const n=yi[t.kind];let i=0;for(let r=0;r<t.n*30&&i<t.n;r++){const a=e()*Math.PI*2,o=Math.sqrt(e())*t.r,l=Math.round((t.x+Math.cos(a)*o)/2)*2+1,c=Math.round((t.z+Math.sin(a)*o)/2)*2+1,h=Bt(l,c);if(t.water){if(h>-.6||h<-6)continue;let d=!1;for(let f=0;f<8&&!d;f++){const u=f/8*Math.PI*2;Bt(l+Math.cos(u)*6,c+Math.sin(u)*6)>.6&&(d=!0)}if(!d)continue}else if(h<1||Sl(l,c)>.32||bd(l,c))continue;this.list.some(d=>Math.hypot(d.x-l,d.z-c)<(n.type==="tree"?6:3.5))||(this.#i(t.kind,l,c,t.water),i++)}}for(const t of pd){const n=new pc(t.look||{}),i=Bt(t.x,t.z);n.root.position.set(t.x,i,t.z),n.root.rotation.y=e()*6.28,this.root.add(n.root);const r={kind:"npc",def:t,obj:n.root,ch:n,x:t.x,z:t.z,home:{x:t.x,z:t.z},name:t.name,wander:t.bank||t.shop?0:5,t:e()*5};this.list.push(r),this.npcs.push(r)}for(const t of gd){const n=cc[t.m];for(let i=0;i<t.n;i++){let r=t.x,a=t.z;for(let c=0;c<30;c++){const h=e()*6.28,d=Math.sqrt(e())*t.r;if(r=t.x+Math.cos(h)*d,a=t.z+Math.sin(h)*d,Bt(r,a)>.8&&Sl(r,a)<.35)break}const o=xM(n);this.root.add(o.root);const l={kind:"monster",id:t.m,def:n,model:o,obj:o.root,x:r,z:a,home:{x:r,z:a},hp:n.hp,state:"idle",t:e()*5,name:n.name,dead:0,target:null,cool:0};o.root.position.set(r,Bt(r,a),a),this.list.push(l),this.monsters.push(l)}}for(const t of this.list)t.obj.traverse(n=>{n.userData.entity=t})}#e(e,t,n=6,i=6,r=0){let a=1e9;const o=Math.cos(r),l=Math.sin(r);for(const[c,h]of[[0,0],[-n/2,-i/2],[n/2,-i/2],[-n/2,i/2],[n/2,i/2]])a=Math.min(a,Bt(e+c*o+h*l,t-c*l+h*o));return a}#t(e,t,n){const i=Qh(e);i.position.set(t,Bt(t,n),n),this.root.add(i);const r={kind:"station",res:e,def:yi[e],obj:i,x:t,z:n,name:yi[e].name};return this.g.grid.addCircle(t,n,e==="meteor"?3:1.2),this.reserved.push({x:t,z:n,r:5}),this.list.push(r),r}#i(e,t,n,i){const r=yi[e],a=Qh(e),o=i?i==="lava"?this.g.lavaLevel??0:0:Bt(t,n);a.position.set(t,o,n),a.rotation.y=(t*13.7+n*7.1)%6.28,this.root.add(a);const l={kind:"node",res:e,def:r,obj:a,x:t,z:n,name:r.name,depleted:0,picks:r.picks||0,water:!!i};return i||this.g.grid.addCircle(t,n,r.type==="tree"?.9:1.1),this.reserved.push({x:t,z:n,r:r.type==="tree"?5:3}),this.list.push(l),l}isReserved(e,t){return this.reserved.some(n=>Math.abs(n.x-e)<n.r&&Math.abs(n.z-t)<n.r&&Math.hypot(n.x-e,n.z-t)<n.r)}deplete(e){e.depleted=e.def.respawn,e.obj.userData.full&&(e.obj.userData.full.visible=!1),e.obj.userData.empty&&(e.obj.userData.empty.visible=!0)}update(e,t,n,i){for(const r of this.list){const a=Math.abs(r.x-n)<700&&Math.abs(r.z-i)<700;r.obj.visible=a&&!(r.kind==="monster"&&r.dead>0&&r.def.respawn>0&&r.state==="gone"),a&&(r.kind==="node"&&(r.depleted>0&&(r.depleted-=e,r.depleted<=0&&(r.depleted=0,r.picks=r.def.picks||0,r.obj.userData.full&&(r.obj.userData.full.visible=!0),r.obj.userData.empty&&(r.obj.userData.empty.visible=!1))),r.obj.userData.rings&&r.obj.userData.rings.forEach((o,l)=>{const c=(t*.5+l/3)%1;o.scale.setScalar(.4+c*1.6),o.material.opacity=.55*(1-c)})),r.kind==="station"&&r.obj.children[0]?.userData.flame&&r.obj.children[0].userData.flame.scale.set(1+Math.sin(t*13)*.08,1+Math.sin(t*9.3)*.15,1),r.kind==="npc"&&this.#n(r,e,t))}this.spinners?.forEach(r=>r.rotation.z+=e*.4)}#n(e,t,n){if(e.talking){e.ch.state="idle",e.ch.update(t);return}if(e.t-=t,e.wander&&e.t<=0&&!e.goal){e.t=4+Math.random()*6;const i=Math.random()*6.28,r=Math.random()*e.wander,a=e.home.x+Math.cos(i)*r,o=e.home.z+Math.sin(i)*r,[l,c]=this.g.grid.toTile(a,o);this.g.grid.walkable(l,c)&&(e.goal={x:a,z:o})}if(e.goal){const i=e.goal.x-e.x,r=e.goal.z-e.z,a=Math.hypot(i,r);if(a<.2)e.goal=null,e.ch.state="idle";else{const o=Math.min(a,1.6*t);e.x+=i/a*o,e.z+=r/a*o,e.obj.rotation.y=Math.atan2(i,r),e.ch.state="walk"}e.obj.position.set(e.x,this.g.groundAt(e.x,e.z),e.z)}e.ch.update(t)}}const _M=s=>pd.find(e=>e.id===s)?.name||s;class MM{constructor(e){this.g=e}get q(){return this.g.player.d.quests}status(e){const t=this.q[e];return t==="done"?"done":t===void 0?"new":"active"}step(e){const t=this.q[e];return typeof t=="number"?tu[e].steps[t]:null}doneCount(){return zn.filter(e=>this.q[e.id]==="done").length}missingReqs(e){const t=this.g.player,n=[];for(const[i,r]of Object.entries(e.req?.skills||{}))t.level(i)<r&&n.push(`${ys(i)} ${r}`);for(const i of e.req?.quests||[])this.q[i]!=="done"&&n.push(tu[i].name);return n}talk(e){const t=this.g.player;for(const n of zn){const i=this.step(n.id);if(!i||i.npc!==e)continue;if(i.need){const a=Object.entries(i.need).filter(([o,l])=>!t.has(o,l));if(a.length)return{lines:[`Still waiting on ${a.map(([o,l])=>`${l>1?l+" ":""}${Ge(o).name.toLowerCase()}`).join(" and ")}.`]};if(!i.keep)for(const[o,l]of Object.entries(i.need))t.remove(o,l)}const r=[...i.say];return this.#e(n),{lines:r,quest:n.name}}for(const n of zn)if(!(n.start!==e||this.status(n.id)!=="new"||this.missingReqs(n).length))return{lines:[n.steps[0].npc===e?n.steps[0].say[0]:"I could use some help."],offer:n};return null}accept(e){this.q[e.id]=0,this.g.ui.message(`Quest started: ${e.name}`,"quest");const t=this.step(e.id),n=t.npc===e.start&&!t.need?t.say.slice(1):[];return t.npc===e.start&&!t.need&&this.#e(e),this.g.events.emit("quests"),n}#e(e){const t=this.step(e.id);if(t?.give)for(const[i,r]of Object.entries(t.give))this.g.player.add(i,r)||this.#t(i,r);const n=this.q[e.id]+1;if(n>=e.steps.length)return this.#i(e);this.q[e.id]=n,this.g.player.d.flags["kills_"+e.id]=0,this.g.events.emit("quests"),this.g.ui.message(this.hint(e.id),"quest"),this.#n(e)}#t(e,t){const n=this.g.player.d.bank;n[e]=(n[e]||0)+t,this.g.ui.message(`Your pack was full, so ${Ge(e).name.toLowerCase()} went to your bank.`)}#i(e){this.q[e.id]="done";const t=this.g.player;for(const[n,i]of Object.entries(e.reward.xp||{}))t.addXp(n,i);e.reward.coins&&t.add("coins",e.reward.coins);for(const[n,i]of Object.entries(e.reward.items||{}))t.add(n,i)||this.#t(n,i);this.g.events.emit("quests"),this.g.ui.questComplete(e),this.g.save()}#n(e){const t=this.step(e.id);t?.drop&&this.g.player.has(t.item)&&this.#e(e)}hint(e){const t=this.step(e);return t?t.hint:""}onKill(e){for(const t of zn){const n=this.step(t.id);if(n&&n.kill===e){const i="kills_"+t.id,r=(this.g.player.d.flags[i]||0)+1;this.g.player.d.flags[i]=r,r>=n.n?this.#e(t):this.g.ui.message(`${t.name}: ${r} of ${n.n}.`,"quest")}}}questDrop(e){for(const t of zn){const n=this.step(t.id);if(n?.drop===e&&!this.g.player.has(n.item)&&Math.random()<n.chance)return n.item}return null}onGather(e){for(const t of zn){const n=this.step(t.id);n?.drop&&n.item===e&&this.#n(t)}}onPickup(e){this.onGather(e)}checkReach(e,t){for(const n of zn){const i=this.step(n.id);i?.reach&&Math.hypot(e-i.reach.x,t-i.reach.z)<i.reach.r&&(this.g.ui.dialog({name:n.name,lines:i.say}),this.#e(n))}}describe(e){const t=this.status(e.id);if(t==="new"){const n=this.missingReqs(e);return{st:t,text:`Start by talking to ${_M(e.start)} (${e.region}).`,miss:n}}return t==="done"?{st:t,text:"Completed."}:{st:t,text:this.hint(e.id),progress:this.step(e.id)?.kill?`${this.g.player.d.flags["kills_"+e.id]||0} of ${this.step(e.id).n}`:null}}}const uu=.6,yM=3.4,SM=6.2;class bM{constructor(e,t){this.stage=e,this.ui=t,t.game=this,this.events=new k_,this.player=Sa.load(this.events),this.time=0,this.tickAcc=0,this.ticks=0,this.path=[],this.pending=null,this.activity=null,this.combat=null,this.groundItems=[],this.fires=[],this.hour=9,this.weather=0,this.weatherTarget=0}async init(e=()=>{}){const t=this.stage,n=Q_();this.streamer=new $_(t.scene,n),e(.1,"Shaping the land"),await jr(),this.streamer.buildFar(),e(.35,"Filling the lakes"),await jr(),this.grid=new rM((a,o)=>this.streamer.heightAt(a,o),(a,o)=>this.streamer.slopeAt(a,o)),this.groundAt=(a,o)=>{const l=this.streamer.heightAt(a,o);for(const c of this.entities?.docks||[]){const{cx:h,cz:d,len:f,rot:u}=c.dockRect,p=Math.cos(-u),v=Math.sin(-u),m=a-h,g=o-d,_=m*p-g*v,w=m*v+g*p;if(Math.abs(_)<1.6&&Math.abs(w)<f/2+.5)return Math.max(l,1.4)}return l},this.entities=new vM(this),this.entities.build(),this.streamer.isReserved=(a,o)=>this.entities.isReserved(a,o),e(.5,"Raising the towns"),await jr();const i=new K_((a,o)=>this.streamer.heightAt(a,o));this.depth=i,this.water=new Z_(new Hi(14e3,14e3),{normals:J_(),depth:i.texture,depthExtent:i.extent,sunDirection:t.sunDir}),this.water.rotation.x=-Math.PI/2,this.water.material.uniforms.depthCenter.value=i.center,t.scene.add(this.water);const r=new wn({color:2755074,emissive:16734746,emissiveIntensity:1.6,roughness:.6});this.lava=new ut(new ec(900,48),r),this.lava.rotation.x=-Math.PI/2,this.lava.position.set(-2150,26,-2150),t.scene.add(this.lava),this.lavaLevel=26,this.falls=eM(),t.scene.add(this.falls.group),this.wind={value:0};for(const a of sM(this.wind))t.scene.add(a);this.me=new pc(this.player.d.look||{}),t.scene.add(this.me.root),this.pos=new C(this.player.d.pos.x,0,this.player.d.pos.z),this.streamer.setFocus(this.pos.x,this.pos.z,{immediate:!0}),e(.85,"Lighting the lanterns"),await jr(),this.pos.y=this.groundAt(this.pos.x,this.pos.z),this.me.root.position.copy(this.pos),this.updateHeldTool(),this.events.on("equip",()=>this.updateHeldTool()),this.cam=new oM(t.camera,(a,o)=>this.streamer.heightAt(a,o)),this.quests=new MM(this),this.input=new lM(t.renderer.domElement,{onTap:(a,o)=>this.tap(a,o,!1),onLongPress:(a,o)=>this.tap(a,o,!0),onDrag:(a,o)=>this.cam.rotate(a,o),onZoom:a=>this.cam.zoom(a)}),this.raycaster=new Qp,this.marker=new ut(new Ra(.35,.55,20),new Aa({color:16769162,transparent:!0,opacity:.9,depthWrite:!1})),this.marker.rotation.x=-Math.PI/2,this.marker.visible=!1,this.marker.layers.set(1),t.scene.add(this.marker),this.depth.update(this.pos.x,this.pos.z,!0),this.events.on("levelup",({skill:a,level:o})=>this.ui.levelUp(a,o)),this.events.on("xp",a=>this.ui.xpDrop(a)),setInterval(()=>this.save(),15e3),addEventListener("pagehide",()=>this.save()),document.addEventListener("visibilitychange",()=>{document.hidden&&this.save()}),e(1,"Ready")}updateGear(){const e=this.player.d.equip,t={};for(const i of["head","body","legs","hands","feet","shield"]){const r=e[i]&&Ge(e[i].id);r&&(t[i]={color:r.color,metal:qn.some(a=>r.id.startsWith(a.id+"_"))})}const n=JSON.stringify(t);n!==this.gearKey&&(this.gearKey=n,this.me.setGear(t))}save(){this.player.d.pos={x:this.pos.x,z:this.pos.z},this.player.save()}updateHeldTool(){this.updateGear();let t=this.player.d.equip.weapon?.id||null;if(this.activity?.toolShown&&(t=this.activity.toolShown),this.heldId===t)return;if(this.heldId=t,!t)return this.me.setTool(null);const n=Al(t);Ge(t)?.shape==="bow"?(n.rotation.set(0,-Math.PI/2,Math.PI),n.position.y=.35):(n.rotation.x=Math.PI/2,n.position.y=-.02),this.me.setTool(n)}pick(e,t){const n=new ne(e/innerWidth*2-1,-(t/innerHeight)*2+1);this.raycaster.setFromCamera(n,this.stage.camera),this.raycaster.layers.enableAll();const i=this.entities.list.filter(d=>d.obj.visible&&Math.abs(d.x-this.pos.x)<160&&Math.abs(d.z-this.pos.z)<160&&d.kind!=="building").map(d=>d.obj);for(const d of this.groundItems)i.push(d.obj);const r=this.raycaster.intersectObjects(i,!0);let a=null,o=1/0;for(const d of r){let f=d.object;for(;f&&!f.userData.entity&&!f.userData.ground;)f=f.parent;if(f){a=f.userData.entity||f.userData.ground,o=d.distance;break}}const l=[];for(const d of this.streamer.chunks.values())Math.max(Math.abs(d.cx-this.streamer.focus.x),Math.abs(d.cz-this.streamer.focus.y))<=1&&l.push(d.mesh);const c=this.raycaster.intersectObjects(l,!1)[0];let h=c?c.point:null;if(!h||h.y<0){const d=-this.raycaster.ray.origin.y/this.raycaster.ray.direction.y;d>0&&(!c||c.point.y<0)&&(h=this.raycaster.ray.at(d,new C))}if(!a&&h){let d=null,f=2.2;for(const u of this.entities.list){if(u.kind!=="monster"&&u.kind!=="npc"||!u.obj.visible||u.kind==="monster"&&u.dead)continue;const p=Math.hypot(u.x-h.x,u.z-h.z);p<f&&(f=p,d=u)}a=d}return a&&c&&c.distance<o-3&&a.kind!=="monster"&&a.kind!=="npc"&&(a=null),{ent:a,ground:h}}tap(e,t,n){if(this.player.d.hp<=0)return;const i=this.ui.useItem,{ent:r,ground:a}=this.pick(e,t),o=this.optionsFor(r,a,i);if(o.length){if(n&&o.length>1)return this.ui.contextMenu(e,t,o);o[0].run()}}optionsFor(e,t,n){const i=[];if(this.player,n){const r=Ge(n.id);return e?i.push({label:`Use ${r.name} on ${e.name||"it"}`,run:()=>this.goDo(e,{use:n})}):t&&i.push({label:"Walk here",run:()=>{this.ui.cancelUse(),this.walkTo(t.x,t.z)}}),i}if(e){const r=e.name||"";if(e.kind==="node"){const a=e.def,o=a.type==="tree"?"Chop":a.type==="rock"?"Mine":a.type==="fish"?a.action:a.verb||"Pick";i.push({label:`${o} ${a.type==="fish"?"":r}`.trim(),run:()=>this.goDo(e)})}else e.kind==="station"?i.push({label:`${e.def.action} at ${r.toLowerCase()}`,run:()=>this.goDo(e)}):e.kind==="npc"?(i.push({label:`Talk to ${r}`,run:()=>this.goDo(e,{talk:!0})}),e.def.bank&&i.push({label:"Bank",run:()=>this.goDo(e,{bank:!0})}),e.def.shop&&i.push({label:"Trade",run:()=>this.goDo(e,{trade:!0})})):e.kind==="monster"&&!e.dead?i.push({label:`Attack ${r} (level ${e.def.level})`,run:()=>this.attack(e)}):e.kind==="ground"?i.push({label:`Take ${Ge(e.id).name}`,run:()=>this.goDo(e,{take:!0})}):e.kind==="fire"&&i.push({label:"Cook on fire",run:()=>this.goDo(e)});e.kind!=="ground"&&i.push({label:`Examine ${r}`,run:()=>this.ui.message(this.examine(e))})}return t&&i.push({label:"Walk here",run:()=>this.walkTo(t.x,t.z)}),e&&e.kind==="monster"&&e.dead&&(i.length=i.filter(r=>r.label==="Walk here").length),i.length&&i[0].label==="Walk here"&&e,i}examine(e){if(e.kind==="monster")return`${e.def.name}, level ${e.def.level}.`;if(e.kind==="npc")return`${e.name}.`;if(e.kind==="node"){const t=e.def;return t.lvl?`Needs ${ys(t.skill)} level ${t.lvl}.`:`${t.name}.`}return`${e.name}.`}stopAll(){this.activity=null,this.combat=null,this.pending=null,this.me.state="idle",this.talkingTo&&(this.talkingTo.talking=!1,this.talkingTo=null),this.updateHeldTool()}walkTo(e,t,n=null,i=0,r=null){this.stopAll();const[a,o]=this.grid.toTile(this.pos.x,this.pos.z),[l,c]=r||this.grid.toTile(e,t),h=this.grid.findPath(a,o,l,c,{near:i});return h?(this.path=h.map(([d,f])=>this.grid.center(d,f)),i||(this.marker.position.set(e,this.groundAt(e,t)+.08,t),this.marker.visible=!0,this.markerT=1.2),this.pending=n,!this.path.length&&n&&(this.pending=null,n()),!0):(this.ui.message("You can't reach that."),!1)}goDo(e,t={}){const n=e.kind==="node"&&e.water,i=e.kind==="npc"?1:n?3:e.kind==="building"?4:e.kind==="ground"?0:1,[r,a]=this.grid.toTile(e.x,e.z);this.walkTo(e.x,e.z,()=>this.interact(e,t),i,[r,a]),e.kind==="npc"&&(e.goal=null)}face(e,t){this.me.root.rotation.y=Math.atan2(e-this.pos.x,t-this.pos.z)}interact(e,t){this.face(e.x,e.z);const n=this.player;if(t.use)return this.useOn(t.use,e);if(t.take)return this.takeGround(e);if(e.kind==="npc"){if(t.bank||e.def.bank&&!t.talk)return this.ui.openBank();if(t.trade)return this.ui.openShop(qh[e.def.shop]);e.talking=!0,this.talkingTo=e,e.obj.rotation.y=Math.atan2(this.pos.x-e.x,this.pos.z-e.z);const r=this.quests.talk(e.def.id),a=()=>{e.talking=!1,this.talkingTo=null};if(r?.offer)return this.ui.dialog({name:e.name,lines:r.lines,choices:[{label:`Start "${r.offer.name}"`,run:()=>{const l=this.quests.accept(r.offer);l.length?this.ui.dialog({name:e.name,lines:l,onClose:a}):a()}},{label:"Not right now",run:a}]});if(r)return this.ui.dialog({name:e.name,lines:r.lines,onClose:a});const o=[];return e.def.bank&&o.push({label:"Open my bank",run:()=>{a(),this.ui.openBank()}}),e.def.shop&&o.push({label:"Show me your wares",run:()=>{a(),this.ui.openShop(qh[e.def.shop])}}),this.ui.dialog({name:e.name,lines:e.def.talk?[e.def.talk[Math.floor(Math.random()*e.def.talk.length)]]:["Good day."],choices:o.length?[...o,{label:"Goodbye",run:a}]:null,onClose:a})}if(e.kind==="station"||e.kind==="fire")return this.station(e);if(e.kind==="building"&&e.locked){if(!n.has(e.locked))return this.ui.message("The door is locked.");this.quests.checkReach(this.pos.x,this.pos.z);return}const i=Jr(this,e);i&&this.startActivity(i,e)}startActivity(e,t){this.activity={...e,ent:t,count:0};const n={chop:"wc",mine:"mine"};if(n[e.anim]){const i=this.bestToolId(n[e.anim]);this.activity.toolShown=i}else e.anim==="fish"&&t?.def?.tool&&(this.activity.toolShown=t.def.tool);this.updateHeldTool(),this.me.state=e.anim}bestToolId(e){let t=null,n=0;const i=r=>{const a=Ge(r)?.tool;a?.[e]>n&&!this.player.meetsReq(r)&&(n=a[e],t=r)};for(const r of this.player.d.inv)r&&i(r.id);return this.player.d.equip.weapon&&i(this.player.d.equip.weapon.id),t}station(e){const t=this.player,n=e.kind==="fire"?"campfire":e.res;let i=[];if(n==="campfire"||n==="range")i=F_(t);else if(n==="furnace")i=Rl();else if(n==="anvil"){if(!t.hasTool("hammer"))return this.ui.message("You need a hammer to work the metal.");i=Ed()}else if(n==="spinning_wheel")i=[{id:"bowstring",lvl:1,xp:15,needs:{flax:1},skill:"crafting"},{id:"thread",lvl:1,xp:5,needs:{flax:1},skill:"crafting"}];else if(n==="tanner")i=[{id:"leather",lvl:1,xp:0,needs:{cowhide:1,coins:5},skill:"crafting"}];else if(n==="meteor")return this.quests.checkReach(this.pos.x,this.pos.z),this.ui.message("The crater is still warm.");if(!i.length)return this.ui.message(n==="campfire"||n==="range"?"You have nothing to cook.":"Nothing to make here.");this.ui.makeMenu(e.name,i,(r,a)=>{const o=Jr(this,e,{recipe:r,count:a});o&&this.startActivity(o,e)})}useOn(e,t){this.ui.cancelUse();const n=this.player;if(t.kind==="station"||t.kind==="fire")return this.station(t);if(t.kind==="node"&&t.water&&e.id==="jug"){const i=n.count("jug");return n.remove("jug",i),n.add("water_jug",i),this.ui.message("You fill the jug with water.")}if(t.kind==="npc")return this.interact(t,{talk:!0});this.ui.message("Nothing interesting happens.")}combine(e,t){const n=this.player,i=(o,l)=>e===o&&t===l||e===l&&t===o,r=[e,t].find(o=>o.endsWith("_logs"));if(r&&(e==="tinderbox"||t==="tinderbox"))return this.lightFire(r);const a=["knife","needle","chisel"].find(o=>e===o||t===o);if(a){const o=Cl(n,a).filter(l=>Object.keys(l.needs).includes(e===a?t:e)||a==="needle");return o.length?this.ui.makeMenu(ys(Ge(a).name),o,(l,c)=>{const h=Jr(this,null,{recipe:l,count:c});h&&this.startActivity(h,null)}):this.ui.message("Nothing interesting happens.")}if([e,t].some(o=>o==="arrow_shafts"||o==="feathers"||o.endsWith("_arrowheads"))){const o=Cl(n,"arrows");return this.ui.makeMenu("Fletching",o,(l,c)=>{const h=Jr(this,null,{recipe:l,count:c});h&&this.startActivity(h,null)})}if(i("flour","water_jug"))return this.ui.message("Bake it at a range or a fire.");this.ui.message("Nothing interesting happens.")}lightFire(e){const t=this.player,n={pine_logs:1,oak_logs:15,willow_logs:30,maple_logs:45,ironwood_logs:60,emberbark_logs:75}[e]||1,i={pine_logs:40,oak_logs:60,willow_logs:90,maple_logs:135,ironwood_logs:200,emberbark_logs:300}[e]||40;if(t.level("firemaking")<n)return this.ui.message(`You need Firemaking level ${n} to light these.`);const[r,a]=this.grid.toTile(this.pos.x,this.pos.z);if(this.fires.some(o=>o.i===r&&o.j===a))return this.ui.message("You can't light a fire here.");this.stopAll(),this.me.state="cook",this.activity={anim:"cook",every:3,count:0,tick:()=>{if(Math.random()<Math.min(.95,.5+(t.level("firemaking")-n)*.03)){t.remove(e,1),t.addXp("firemaking",i),this.spawnFire(this.pos.x,this.pos.z,60+n),this.ui.message("The fire catches and the logs begin to burn.");for(const[o,l]of[[-1,0],[1,0],[0,1],[0,-1]])if(this.grid.walkable(r+o,a+l)){const c=this.grid.center(r+o,a+l);this.path=[c];break}return"stop"}return"continue"}}}spawnFire(e,t,n){const i=new Qe,r=new ut(new rn(.35,.9,6),new wn({color:16752704,emissive:16747050,emissiveIntensity:3}));r.position.y=.5,i.add(r);for(let f=0;f<3;f++){const u=new ut(new Ye(.08,.08,.9,5),new wn({color:4861984}));u.rotation.set(Math.PI/2,f*1.05,0),u.position.y=.1,i.add(u)}const a=new lr(16747066,6,10,2);a.position.y=1,i.add(a);const[o,l]=this.grid.toTile(e,t),c=this.grid.center(o,l);i.position.set(c.x,this.groundAt(c.x,c.z),c.z),this.stage.scene.add(i);const h=this.grid.blockTile(c.x,c.z),d={kind:"fire",name:"Fire",obj:i,x:c.x,z:c.z,i:o,j:l,life:n,flame:r,undo:h};i.traverse(f=>f.userData.entity=d),this.fires.push(d),this.entities.list.push(d)}dropToGround(e,t,n,i){const r=Al(e);r.scale.setScalar(.7);const a=this.groundAt(n,i);r.position.set(n+(Math.random()-.5),a+.15,i+(Math.random()-.5)),r.rotation.y=Math.random()*6,this.stage.scene.add(r);const o={kind:"ground",id:e,n:t,obj:r,x:r.position.x,z:r.position.z,life:180,name:Ge(e).name};r.traverse(l=>l.userData.ground=o),this.groundItems.push(o)}takeGround(e){if(this.groundItems.includes(e)){if(!this.player.canAdd(e.id,e.n))return this.ui.message("Your pack is full.");this.player.add(e.id,e.n),this.quests.onPickup(e.id),this.removeGround(e)}}removeGround(e){this.stage.scene.remove(e.obj),this.groundItems=this.groundItems.filter(t=>t!==e)}attack(e){if(e.dead)return;const t=Ge(this.player.d.equip.weapon?.id||"coins")?.equip?.ranged;this.stopAll(),this.combat={m:e,ranged:t,cd:0},e.target=this}playerStats(){const e=this.player,t=e.bonuses(),n=e.d.style;return{atk:e.level("attack")+(n==="attack"?3:0),str:e.level("strength")+(n==="strength"?3:0),def:e.level("defence")+(n==="defence"?3:0),atkB:t.atk,strB:t.str,defB:t.def,rng:e.level("archery"),rngB:t.rng}}combatTick(){const e=this.combat;if(!e)return;const t=e.m;if(t.dead){this.combat=null,this.me.state="idle";return}const n=Math.hypot(t.x-this.pos.x,t.z-this.pos.z),i=e.ranged?14:1.9+(t.def.scale||1)*.6;if(n>i){if(!this.path.length||this.ticks%2===0){const[c,h]=this.grid.toTile(this.pos.x,this.pos.z),[d,f]=this.grid.toTile(t.x,t.z),u=this.grid.findPath(c,h,d,f,{near:e.ranged?6:1,maxNodes:4e3});u?this.path=u.map(([p,v])=>this.grid.center(p,v)):(this.ui.message("You can't reach that."),this.combat=null)}return}if(this.path=[],this.face(t.x,t.z),this.me.state="attack",e.cd-=1,e.cd>0)return;const r=Ge(this.player.d.equip.weapon?.id||"coins")?.equip;e.cd=Math.round(4*(r?.speed||1.1));const a=this.player,o=this.playerStats();let l;if(e.ranged){const c=a.d.equip.ammo;if(!c){this.ui.message("You have no arrows equipped."),this.combat=null;return}c.n--,c.n<=0&&delete a.d.equip.ammo,this.events.emit("equip");const h=Ge(c.id).ammo?.str||0;l=So({atk:o.rng,str:o.rng,atkB:o.rngB,strB:h},bo(t.id)),this.ui.projectile?.(this.pos,t),Math.random()<.7||this.dropToGround(c?.id||"bronze_arrows",1,t.x,t.z),l&&(a.addXp("archery",l*4),a.addXp("hitpoints",l*1.33))}else l=So(o,bo(t.id)),l&&(a.addXp(a.d.style,l*4),a.addXp("hitpoints",l*1.33));l=Math.min(l,t.hp),t.hp-=l,this.ui.hitsplat(t,l),t.hp<=0&&this.killMonster(t)}killMonster(e){e.dead=e.def.respawn,e.state="dead",e.target=null,this.combat=null,this.me.state="idle",this.ui.message(`You defeat the ${e.def.name.toLowerCase()}.`);for(const[n,i,r]of e.def.drops){if(Math.random()>r)continue;const a=Array.isArray(i)?i[0]+Math.floor(Math.random()*(i[1]-i[0]+1)):i;this.dropToGround(n,a,e.x,e.z)}const t=this.quests.questDrop(e.id);t&&this.dropToGround(t,1,e.x,e.z),this.player.d.kills[e.id]=(this.player.d.kills[e.id]||0)+1,this.quests.onKill(e.id)}monsterTick(e){if(e.dead)return;const t=Math.hypot(e.x-this.pos.x,e.z-this.pos.z),n=this.player.d.hp>0;if(!e.target&&e.def.aggro&&n&&t<7&&this.player.combat<e.def.level*2+2&&Math.hypot(e.x-e.home.x,e.z-e.home.z)<30&&(e.target=this),e.target&&(!n||Math.hypot(e.x-e.home.x,e.z-e.home.z)>40||t>30)&&(e.target=null,e.goal={...e.home}),!e.target)return;const i=1.8+(e.def.scale||1)*.6;if(t>i){e.goal={x:this.pos.x,z:this.pos.z,stop:i*.8};return}if(e.goal=null,e.cool-=1,e.cool>0)return;e.cool=5,e.state="attack",e.attackT=.5;const r=this.playerStats(),a=Math.min(this.player.d.hp,So(bo(e.id),{def:r.def,defB:r.defB}));this.player.d.hp-=a,a&&this.player.d.style,this.ui.hitsplat({obj:this.me.root,model:{height:2}},a,!0),!this.combat&&this.player.d.flags.autoRetaliate!==!1&&n&&!this.path.length&&!this.activity&&this.attack(e),this.player.d.hp<=0&&this.die()}die(){this.stopAll(),this.path=[],this.me.state="dead",this.ui.message("Oh dear, you have been knocked out. You wake up somewhere safer."),setTimeout(()=>{let e=h_,t=1e9;for(const n of gr){const i=Math.hypot(n.x-this.pos.x,n.z-this.pos.z);i<t&&(t=i,e=n)}this.teleport(e.x-12,e.z+16),this.player.d.hp=this.player.maxHp,this.me.state="idle";for(const n of this.entities.monsters)n.target&&(n.target=null)},2500)}teleport(e,t){const[n,i]=this.grid.toTile(e,t);let r=null;for(let a=0;a<20&&!r;a++)for(let o=-a;o<=a&&!r;o++)for(let l=-a;l<=a&&!r;l++)this.grid.walkable(n+l,i+o)&&(r=this.grid.center(n+l,i+o));r||={x:e,z:t},this.pos.set(r.x,0,r.z),this.streamer.setFocus(r.x,r.z,{immediate:!0}),this.pos.y=this.groundAt(r.x,r.z),this.cam.first=!0,this.depth.update(r.x,r.z,!0)}eat(e){const t=this.player.d.inv[e];if(!t)return;const n=Ge(t.id);if(!n.food||this.eatCd>0)return;this.eatCd=3,this.player.removeSlot(e,1);const i=this.player.d.hp;this.player.d.hp=Math.min(this.player.maxHp,i+n.food),this.ui.message(`You eat the ${n.name.toLowerCase()}. It heals ${this.player.d.hp-i}.`),this.combat&&(this.combat.cd+=1)}tick(){if(this.ticks++,this.eatCd>0&&this.eatCd--,this.activity&&!this.path.length){const e=this.activity;e.count++,e.count%e.every===0&&e.tick()==="stop"&&(this.activity=null,this.me.state="idle",this.updateHeldTool())}this.combatTick();for(const e of this.entities.monsters)Math.abs(e.x-this.pos.x)<80&&Math.abs(e.z-this.pos.z)<80&&this.monsterTick(e);this.ticks%15===0&&this.player.d.hp<this.player.maxHp&&this.player.d.hp>0&&this.player.d.hp++,this.ticks%5===0&&this.quests.checkReach(this.pos.x,this.pos.z)}update(e){for(this.time+=e,this.player.d.playSeconds+=e,this.tickAcc+=e;this.tickAcc>=uu;)this.tickAcc-=uu,this.tick();if(this.eatCd>0&&this.ticks===0&&(this.eatCd=0),this.path.length){let n=(this.player.d.run?SM:yM)*e;for(;n>0&&this.path.length;){const i=this.path[0],r=i.x-this.pos.x,a=i.z-this.pos.z,o=Math.hypot(r,a);o<=n?(this.pos.x=i.x,this.pos.z=i.z,n-=o,this.path.shift()):(this.pos.x+=r/o*n,this.pos.z+=a/o*n,n=0,this.me.root.rotation.y=Eo(this.me.root.rotation.y,Math.atan2(r,a),Math.min(1,e*14)))}if(this.me.state=this.player.d.run?"run":"walk",!this.path.length&&(this.me.state=this.combat?"attack":"idle",this.pending)){const i=this.pending;this.pending=null,i()}}this.pos.y=this.groundAt(this.pos.x,this.pos.z),this.me.root.position.copy(this.pos),this.me.update(e);for(const t of this.entities.monsters)if(!(!t.obj.visible&&!t.dead)){if(t.dead){t.dead-=e,t.dead<=0&&(t.dead=0,t.hp=t.def.hp,t.x=t.home.x,t.z=t.home.z,t.state="idle",t.obj.visible=!0),t.obj.visible=t.dead>t.def.respawn-1.5&&t.dead>0?!0:t.dead<=0,hu(t.model,"dead",this.time);continue}if(!t.goal&&!t.target&&Math.random()<e*.15){const n=Math.random()*6.28,i=Math.random()*10;t.goal={x:t.home.x+Math.cos(n)*i,z:t.home.z+Math.sin(n)*i,stop:.2,slow:!0}}if(t.goal){const n=t.goal.x-t.x,i=t.goal.z-t.z,r=Math.hypot(n,i);if(r<=(t.goal.stop||.2))t.goal=null,t.state="idle";else{const a=Math.min(r,t.def.speed*(t.goal.slow?.5:1.6)*e),o=t.x+n/r*a,l=t.z+i/r*a,[c,h]=this.grid.toTile(o,l);this.grid.walkable(c,h)?(t.x=o,t.z=l):t.goal=null,t.obj.rotation.y=Eo(t.obj.rotation.y,Math.atan2(n,i),Math.min(1,e*8)),t.state="walk"}}else t.target&&(t.obj.rotation.y=Eo(t.obj.rotation.y,Math.atan2(this.pos.x-t.x,this.pos.z-t.z),Math.min(1,e*8)),t.state==="walk"&&(t.state="idle"));t.attackT>0&&(t.attackT-=e,t.attackT<=0&&t.state==="attack"&&(t.state="idle")),t.obj.position.set(t.x,this.groundAt(t.x,t.z),t.z),hu(t.model,t.state,this.time)}for(const t of[...this.fires])t.life-=e,t.flame.scale.set(1+Math.sin(this.time*13+t.x)*.08,1+Math.sin(this.time*9+t.z)*.18,1),t.life<=0&&(this.stage.scene.remove(t.obj),t.undo(),this.fires=this.fires.filter(n=>n!==t),this.entities.list=this.entities.list.filter(n=>n!==t));for(const t of[...this.groundItems])t.life-=e,t.obj.rotation.y+=e*.6,t.life<=0&&this.removeGround(t);this.markerT>0&&(this.markerT-=e,this.marker.scale.setScalar(1+(1.2-this.markerT)*.4),this.marker.material.opacity=Math.min(1,this.markerT),this.markerT<=0&&(this.marker.visible=!1)),this.entities.update(e,this.time,this.pos.x,this.pos.z),this.streamer.setFocus(this.pos.x,this.pos.z),this.streamer.update(this.firstFrames?3:5),this.depth.update(this.pos.x,this.pos.z)&&(this.water.material.uniforms.depthCenter.value=this.depth.center),this.water.position.set(Math.round(this.pos.x/100)*100,0,Math.round(this.pos.z/100)*100),this.water.material.uniforms.time.value=this.time,this.falls.update(this.time),this.wind.value=this.time,this.#e(e),this.cam.update(this.pos,e),ya.cam.value.copy(this.stage.camera.position),ya.target.value.set(this.pos.x,this.pos.y+1.2,this.pos.z),this.stage.followShadow(this.pos),this.ui.frame(e)}#e(e){const t=fc(this.pos.x,this.pos.z);this.hour=(this.player.d.flags.hour??9)+e*(24/2400),this.hour>=24&&(this.hour-=24),this.player.d.flags.hour=this.hour,Math.random()<e/240&&(this.weatherTarget=Math.random()<.65?0:Math.random()*.8);const n=(t.mirefen||0)*.5+(t.ashen||0)*.35;if(this.weather+=(Math.max(this.weatherTarget,n)-this.weather)*Math.min(1,e*.05),!this.envT||this.time-this.envT>1.5){this.envT=this.time,this.stage.setTime(this.hour,this.weather);const i=this.water.material.uniforms,r=t.mirefen||0,a=Math.min(1,(t.saltreach||0)*1.2);i.shallow.value.setHex(5227711).lerp(new Re(5925434),r).lerp(new Re(3844272),a*(1-r)),i.deep.value.setHex(1003363).lerp(new Re(2764832),r).lerp(new Re(667728),a*(1-r)),i.rain.value=this.weather;const o=this.stage.nightAmt;i.night.value=o,this.stage.lightDir&&i.moonDir.value.copy(this.stage.lightDir),X_(async()=>{const{windowMat:c,lampMat:h}=await Promise.resolve().then(()=>cM);return{windowMat:c,lampMat:h}},void 0,import.meta.url).then(({windowMat:c,lampMat:h})=>{c.emissiveIntensity=o*2.2,h.emissiveIntensity=.15+o*2.6});const l=dc(this.pos.x,this.pos.z);l?.id!==this.region&&(this.region=l?.id,l&&this.ui.regionToast(l.name))}}}function Eo(s,e,t){let n=e-s;for(;n>Math.PI;)n-=Math.PI*2;for(;n<-Math.PI;)n+=Math.PI*2;return s+n*t}const jr=()=>new Promise(s=>requestAnimationFrame(()=>s())),yn=new URLSearchParams(location.search),ba=document.getElementById("loading"),wM=ba.querySelector(".bar > div"),Id=ba.querySelector(".step"),TM=(s,e)=>{wM.style.width=`${Math.round(s*100)}%`,e&&(Id.textContent=e)};async function EM(){const s=yn.get("quality")||localStorage.getItem("lakebound-quality")||"high",e=new n_(document.getElementById("view"),{shot:yn.has("shot"),quality:s}),t=new G_(document.getElementById("ui"),e),n=new bM(e,t);if(window.game=n,await n.init(TM),t.attach(n),yn.has("at")){const[a,o]=yn.get("at").split(",").map(Number);n.teleport(a,o)}yn.has("hour")&&(n.player.d.flags.hour=+yn.get("hour")),yn.has("yaw")&&(n.cam.yaw=+yn.get("yaw")),yn.has("pitch")&&(n.cam.pitch=+yn.get("pitch")),yn.has("dist")&&(n.cam.dist=+yn.get("dist")),ba.style.opacity="0",setTimeout(()=>ba.remove(),700);let i=performance.now();const r=a=>{const o=Math.min(.05,(a-i)/1e3);i=a,n.update(o),e.render()};if(yn.has("shot")){n.firstFrames=!0;for(let a=0;a<40;a++)n.update(.05);for(let a=0;a<60&&n.streamer.queue.length;a++)n.streamer.update(50);n.update(.016),e.render(),window.__ready=!0,window.__step=(a=1,o=.05)=>{for(let l=0;l<a;l++)n.update(o);e.render()}}else e.renderer.setAnimationLoop(r)}EM().catch(s=>{Id.textContent="Something went wrong: "+s.message,console.error(s)});
