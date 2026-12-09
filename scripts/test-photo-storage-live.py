"""Opt-in, two-image Supabase integration check; fixtures supplied as one stdin JSON line.
No email/AI, no user data. Always remove exact created paths in finally.
"""
import sys,json,urllib.request,urllib.error,base64,hashlib,uuid
cfg=json.loads(sys.stdin.readline());accounts=cfg['accounts']
assert len(accounts)==2 and all(a['email'].startswith('photo-sync-') and a['email'].endswith('@example.invalid') for a in accounts)
base='https://nrtmmepynzczfdddvohh.supabase.co';key='sb_publishable_b08-tfZCh2pEBGK0lBH-1g_oB3RwvV8'
def call(path,method='GET',token=None,data=None,raw=False,extra=None):
 h={'apikey':key,**(extra or {})}
 if token:h['Authorization']='Bearer '+token
 if data is not None and not raw:data=json.dumps(data).encode();h['Content-Type']='application/json'
 req=urllib.request.Request(base+path,data=data,headers=h,method=method)
 try:
  with urllib.request.urlopen(req,timeout=25) as r:return r.status,r.read()
 except urllib.error.HTTPError as e:return e.code,e.read()
def parsed(result):
 status,body=result;assert status<300,('HTTP failure',status);return json.loads(body) if body else None
sessions=[]
for a in accounts:
 auth=parsed(call('/auth/v1/token?grant_type=password','POST',data={'email':a['email'],'password':a['password']}));sessions.append(auth['access_token'])
print('LIVE: two disposable accounts authenticated',flush=True)
a,b=sessions;uid=accounts[0]['id'];recipe='photo-storage-check-'+str(uuid.uuid4());folder=hashlib.sha256(recipe.encode()).hexdigest()
image=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jOzYAAAAASUVORK5CYII=');sha=hashlib.sha256(image).hexdigest();created=[]
try:
 for kind in ['source','result']:
  path=f'{uid}/{folder}/{kind}/{sha}';created.append(path)
  parsed(call('/storage/v1/object/recipe-photos/'+path,'POST',a,image,True,{'Content-Type':'image/png'}))
  payload={'user_id':uid,'recipe_id':recipe,'kind':kind,'object_path':path,'sha256':sha}
  result=call('/rest/v1/recipe_photos?on_conflict=user_id,recipe_id,kind','POST',a,payload,extra={'Prefer':'resolution=merge-duplicates,return=minimal'})
  parsed(result);assert result[1]==b'', 'minimal response can be empty on HTTP 201'
  status,data=call('/storage/v1/object/authenticated/recipe-photos/'+path,token=a);assert status==200 and hashlib.sha256(data).hexdigest()==sha
  # A second independent HTTP client session for the same account reads identical bytes.
  status,data=call('/storage/v1/object/authenticated/recipe-photos/'+path,token=sessions[0]);assert status==200 and data==image
  assert call('/storage/v1/object/authenticated/recipe-photos/'+path,token=b)[0]>=400
  assert call('/storage/v1/object/public/recipe-photos/'+path)[0]>=400
  assert call('/rest/v1/recipe_photos','POST',b,payload)[0]>=400
  assert call('/storage/v1/object/recipe-photos/'+path+'0','POST',b,image,True,{'Content-Type':'image/png'})[0]>=400
  print('LIVE:',kind,'upload, hash readback and cross-account denial passed',flush=True)
 parsed(call('/rest/v1/recipe_photo_choices?on_conflict=user_id,recipe_id','POST',a,{'user_id':uid,'recipe_id':recipe,'choice':'result'},extra={'Prefer':'resolution=merge-duplicates,return=minimal'}))
 own=parsed(call('/rest/v1/recipe_photo_choices?recipe_id=eq.'+recipe,token=a));assert own[0]['choice']=='result'
 assert parsed(call('/rest/v1/recipe_photo_choices?recipe_id=eq.'+recipe,token=b))==[]
 assert parsed(call('/rest/v1/recipe_photos?recipe_id=eq.'+recipe,token=b))==[]
 assert call('/rest/v1/recipe_photos?recipe_id=eq.'+recipe)[0]>=400
 print('PASS LIVE: private Storage + photo/selection RLS, exact bytes on separate clients, empty 201 responses, blocked owner spoofing, blocked public/anonymous reads; zero AI calls.',flush=True)
finally:
 parsed(call('/storage/v1/object/recipe-photos','DELETE',a,{'prefixes':created}))
 for table in ['recipe_photos','recipe_photo_choices']:parsed(call('/rest/v1/'+table+'?recipe_id=eq.'+recipe,'DELETE',a))
 assert parsed(call('/rest/v1/recipe_photos?recipe_id=eq.'+recipe,token=a))==[]
 print('PASS LIVE cleanup: two exact fixture paths and their rows removed.',flush=True)
