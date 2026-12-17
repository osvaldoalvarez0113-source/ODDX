import re,unicodedata
def norm(s):
    s=unicodedata.normalize('NFD',s or ''); s=''.join(c for c in s if not unicodedata.combining(c)).lower()
    return re.sub(r'\s+',' ',re.sub(r'[^a-z ]+',' ',s)).strip()
