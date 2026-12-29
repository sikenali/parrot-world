// rehype 插件：把连续的多张图片自动包成一行网格。
// 用法（Markdown 里连续放图即可，无需特殊语法）：
//   ![a](/photos/1.jpg)
//   ![b](/photos/2.jpg)
//   ![c](/photos/3.jpg)
// → <div class="post-image-grid" data-count="3"><img/><img/><img/></div>
// 2 张 → data-count="2"；单张保持 <p><img></p>。
// react-markdown 默认会把孤立图片包进 <p>，这里识别「仅含图片的 <p>」并合并。

type AnyNode = any;

function isImageParagraph(node: AnyNode): boolean {
  if (!node || node.type !== 'element' || node.tagName !== 'p') return false;
  const kids = (node.children || []).filter(
    (c: AnyNode) => !(c.type === 'text' && !c.value.trim()),
  );
  return kids.length > 0 && kids.every((c: AnyNode) => c.type === 'element' && c.tagName === 'img');
}

function extractImgs(p: AnyNode): AnyNode[] {
  return (p.children || []).filter(
    (c: AnyNode) => c.type === 'element' && c.tagName === 'img',
  );
}

function isWhitespaceText(node: AnyNode): boolean {
  return !!node && node.type === 'text' && !node.value.trim();
}

function processChildren(children: AnyNode[]): AnyNode[] {
  const out: AnyNode[] = [];
  let i = 0;
  while (i < children.length) {
    const node = children[i];
    if (isImageParagraph(node)) {
      // 收集连续多个图片段落（中间允许空白文本节点，即 Markdown 空行）。
      const imgs: AnyNode[] = [];
      let k = i;
      while (k < children.length) {
        if (isImageParagraph(children[k])) {
          imgs.push(...extractImgs(children[k]));
          k++;
        } else if (isWhitespaceText(children[k]) && k + 1 < children.length && isImageParagraph(children[k + 1])) {
          k++; // 跳过两图段之间的空行文本
        } else {
          break;
        }
      }
      if (imgs.length >= 2) {
        out.push({
          type: 'element',
          tagName: 'div',
          properties: {
            className: ['post-image-grid'],
            'data-count': String(imgs.length),
          },
          children: imgs,
        });
        i = k;
      } else {
        out.push(node);
        i++;
      }
    } else {
      if (node && node.type === 'element' && Array.isArray(node.children)) {
        node.children = processChildren(node.children);
      }
      out.push(node);
      i++;
    }
  }
  return out;
}

export default function rehypeImageGrid() {
  return (tree: AnyNode) => {
    if (tree && Array.isArray(tree.children)) {
      tree.children = processChildren(tree.children);
    }
  };
}
