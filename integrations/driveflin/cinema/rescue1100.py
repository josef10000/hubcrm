"""Run on a Drive-synced local folder with ffmpeg and ffprobe on PATH."""
import argparse, json, subprocess, pathlib, tempfile

def prepare(path, force, index):
    info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(path)]))
    tracks=[t for t in info['streams'] if t['codec_type']=='audio']
    if not tracks:
        raise ValueError('Sem áudio')
    def rank(t):
        tags=t.get('tags',{})
        return (bool(t.get('disposition',{}).get('comment') or t.get('disposition',{}).get('visual_impaired')),tags.get('language','').lower() not in ['por','pt','pt-br'],not t.get('disposition',{}).get('default'))
    t=min(tracks,key=rank) if index is None else tracks[index]
    if not force and index is None and t['codec_name'] in ['aac','mp3','ac3','eac3','opus','vorbis']:
        return
    out=path.with_name(path.name+'.symples.m4a')
    if out.exists() and out.stat().st_mtime_ns>=path.stat().st_mtime_ns:
        return
    with tempfile.TemporaryDirectory(dir=path.parent) as temp:
        dest=pathlib.Path(temp)/'track.m4a'
        subprocess.run(['ffmpeg','-nostdin','-v','error','-xerror','-i',str(path),'-map','0:'+str(t['index']),'-af','aresample=async=1:first_pts=0','-ac','2','-c:a','aac','-b:a','192k','-movflags','+faststart',str(dest)],check=True)
        dest.replace(out)
        print(out)

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('path',type=pathlib.Path)
    p.add_argument('--force',action='store_true')
    p.add_argument('--track',type=int,help='Índice de áudio a partir de zero')
    args=p.parse_args()
    source=args.path.resolve(strict=True)
    failed=False
    for path in source.rglob('*') if source.is_dir() else [source]:
        if path.is_file() and path.suffix.lower() in ['.mp4','.mkv','.mov','.webm','.m4v']:
            try: prepare(path,args.force,args.track)
            except Exception as e:
                failed=True
                print(path,e)
    raise SystemExit(int(failed))
