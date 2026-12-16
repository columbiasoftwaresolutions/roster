"""Check the delivery file and make a review sheet from the actual encode."""
import json
import subprocess as sp

movie="Roster.mp4"
probe=json.loads(sp.check_output(["ffprobe", "-v","error","-show_streams","-of","json",movie]))
video,audio=probe["streams"]
assert (video["codec_name"],video["width"],video["height"],video["pix_fmt"])==("h264",1920,1080,"yuv420p")
assert video["r_frame_rate"]=="60/1" and int(video["nb_frames"])==1680
assert audio["codec_name"]=="aac" and audio["channels"]==2
assert all(float(s["duration"])==28 for s in [video,audio])
sp.run(["ffmpeg","-v","error","-xerror","-i",movie,"-f","null","-"],check=True)
sp.run(["ffmpeg","-v","error","-y","-i",movie,"-vf","fps=1/2,scale=400:225,tile=3x5","-frames:v","1","work/review.jpg"],check=True)
print("Decoded 28 s of H.264 1080p60 and stereo AAC. Review work/review.jpg.")
