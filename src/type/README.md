# Chinese display type

[Google Fonts Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc) is licensed under the SIL Open Font License in OFL.txt. The font has an embedded Adobe copyright notice. The build includes both notices in the offline credits.

The checked-in static WOFF covers the 910 Han and punctuation codepoints used for display. Other dictionary entries use device fonts. The app does not download fonts at runtime from a third party. To regenerate after changing content, run npm run prepare-data and use FontTools on NotoSerifSC[wght].ttf from the source above. In Python with the working directory at the project root, run the following.

```python
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.varLib.instancer import instantiateVariableFont

f = TTFont('NotoSerifSC[wght].ttf')
text = open('src/generated.json', encoding='utf-8').read() + '明语学习说读写听词句漓江漢字闪卡听力口语书写'
chars = {ord(c) for c in text if 0x3000 <= ord(c) <= 0x9fff or 0xff01 <= ord(c) <= 0xff60}
assert chars <= set(f.getBestCmap())
options = subset.Options()
options.hinting = False
options.layout_features = []
scope = subset.Subsetter(options=options)
scope.populate(unicodes=chars)
scope.subset(f)
instantiateVariableFont(f, {'wght': 480}, inplace=True)
f.flavor = 'woff'
f.save('src/type/serif-sc.woff')
```
