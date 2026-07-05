import argparse
import gzip
import xml.etree.ElementTree as ET

def parse(root: ET.Element):
    tracks: ET.Element = root.find("LiveSet/Tracks")
    tempo: ET.Element = root.find("LiveSet/MasterTrack/DeviceChain/Mixer/Tempo")

    for track in tracks:
        if track.tag == "ReturnTrack":
            continue
        if track.tag == "MidiTrack":
            evts = track.find("DeviceChain/MainSequencer/ClipTimeable/ArrangerAutomation/Events")
        else:
            evts = track.find("DeviceChain/MainSequencer/Sample/ArrangerAutomation/Events")
        name = track.find("Name/EffectiveName").attrib["Value"]
        color_id = int(track.find("Color").attrib["Value"])

        print(track.tag)
        for evt in evts:
            disabled = evt.find("Disabled").attrib["Value"] == "true"
            start = float(evt.find("CurrentStart").attrib["Value"])
            end = float(evt.find("CurrentEnd").attrib["Value"])
            name = evt.find("Name").attrib["Value"]
            print(evt.tag, start, end, disabled, name)

            if disabled:
                continue


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("file", type=str)

    args = parser.parse_args()
    filename: str = args.file

    if not filename.endswith(".als"):
        raise ValueError(
            f"This script only works on .als files. Got '{filename}'")

    with gzip.open(filename, 'rb') as f:
        root = ET.fromstring(f.read())

    parse(root)

if __name__ == "__main__":
    main()
