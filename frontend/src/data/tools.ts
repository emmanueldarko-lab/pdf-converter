import type { ToolConfig } from "../types";

export const TOOLS: ToolConfig[] = [
  {
    slug: "pdf-to-word",
    name: "PDF to Word",
    shortName: "PDF to Word",
    cardDescription: "Turn PDFs into editable DOCX documents with layout, tables and images.",
    endpoint: "/convert/pdf-to-word",
    accept: ".pdf,application/pdf",
    acceptLabel: "PDF",
    multiple: false,
    minFiles: 1,
    icon: "file-word",
    h1: "Convert PDF to Word Online for Free",
    seoTitle: "PDF to Word Converter Online – Free PDF to DOCX | PDF Master",
    seoDescription:
      "Convert PDF to Word online with PDF Master. Get an editable DOCX file with paragraphs, tables and images preserved. Free, fast and no installation required.",
    intro:
      "Convert your PDF into an editable Microsoft Word document in seconds. PDF Master rebuilds paragraphs, headings, tables and images into a real DOCX file you can open in Word, Google Docs or LibreOffice. Scanned PDFs can be processed with OCR.",
    outputLabel: "Word document (DOCX)",
    fields: [
      {
        key: "mode",
        label: "Conversion mode",
        type: "select",
        defaultValue: "text",
        options: [
          { value: "text", label: "Standard – editable text, tables and images" },
          { value: "ocr", label: "Scanned PDF – recognise text with OCR" },
        ],
        help: "Choose OCR only for scanned documents or photos of pages. OCR requires Tesseract on the server.",
      },
      {
        key: "pages",
        label: "Pages (optional)",
        type: "text",
        placeholder: "All pages, e.g. 1-3,5",
        help: "Leave empty to convert the whole document.",
      },
      {
        key: "ocr_language",
        label: "OCR language",
        type: "select",
        defaultValue: "eng",
        showIf: (values) => values.mode === "ocr",
        options: [
          { value: "eng", label: "English" },
          { value: "deu", label: "German" },
          { value: "fra", label: "French" },
          { value: "spa", label: "Spanish" },
          { value: "ita", label: "Italian" },
          { value: "por", label: "Portuguese" },
          { value: "nld", label: "Dutch" },
          { value: "pol", label: "Polish" },
          { value: "rus", label: "Russian" },
          { value: "ara", label: "Arabic" },
          { value: "hin", label: "Hindi" },
          { value: "chi_sim", label: "Chinese (Simplified)" },
          { value: "jpn", label: "Japanese" },
        ],
      },
    ],
    steps: [
      { title: "Upload your PDF", text: "Drag and drop the file or browse from your device. The PDF is validated before processing." },
      { title: "Choose how to convert", text: "Use standard conversion for digital PDFs, or OCR for scanned pages." },
      { title: "Download your DOCX", text: "Download the editable Word file as soon as processing completes." },
    ],
    sections: [
      {
        heading: "How to convert PDF to Word",
        paragraphs: [
          "Upload your PDF above and select the conversion mode. Standard conversion analyses the text layer and rebuilds it as native Word paragraphs, tables and images. OCR conversion renders each page and recognises the characters, which is the right choice for scanned documents.",
          "When the job finishes, download the DOCX file and open it in Microsoft Word, Google Docs, LibreOffice Writer or Pages. All processing happens on the PDF Master server, so nothing needs to be installed on your computer.",
        ],
      },
      {
        heading: "How well is formatting preserved?",
        paragraphs: [
          "PDF Master preserves paragraphs, headings, basic tables, images and page structure wherever the source PDF allows it. PDF is a fixed-layout format, so unusual multi-column designs, vector illustrations and custom fonts may be approximated rather than reproduced pixel-for-pixel.",
          "If a PDF has no text layer at all, standard conversion will extract little or no text. Select OCR mode to recognise the text from the page images instead.",
        ],
        bullets: [
          "Digital PDFs: full text, tables and images reconstructed into DOCX",
          "Scanned PDFs: OCR produces editable text but loses the original layout",
          "Encrypted PDFs: remove the password before uploading",
        ],
      },
    ],
    faqs: [
      {
        question: "Is PDF to Word conversion free?",
        answer:
          "Yes. Basic conversion is free and does not require an account. Free users can upload files up to 25 MB and perform up to 20 conversions per day.",
      },
      {
        question: "Will the Word document keep its formatting?",
        answer:
          "Paragraphs, headings, tables and images are reconstructed where technically possible. Complex layouts and unusual fonts may need small manual adjustments after conversion.",
      },
      {
        question: "Can I convert a scanned PDF?",
        answer:
          "Yes, choose the OCR mode. Text recognition requires Tesseract OCR to be installed on the server; if it is unavailable the tool tells you clearly instead of producing an empty document.",
      },
      {
        question: "What happens to my PDF after conversion?",
        answer:
          "Uploaded files are used only for your conversion and converted files are deleted automatically after the configured retention period (60 minutes by default).",
      },
      {
        question: "Which Word formats are supported?",
        answer:
          "PDF Master produces .docx files, the modern Microsoft Word format. Legacy .doc files are not produced or accepted.",
      },
    ],
    related: ["pdf-to-powerpoint", "word-to-pdf", "pdf-to-jpg", "compress-pdf"],
    blogSlugs: ["how-to-convert-pdf-to-word", "how-to-make-a-pdf-editable", "how-to-convert-scanned-pdf-to-word"],
  },
  {
    slug: "pdf-to-powerpoint",
    name: "PDF to PowerPoint",
    shortName: "PDF to PPT",
    cardDescription: "Turn every PDF page into a PowerPoint slide, as images or editable elements.",
    endpoint: "/convert/pdf-to-powerpoint",
    accept: ".pdf,application/pdf",
    acceptLabel: "PDF",
    multiple: false,
    minFiles: 1,
    icon: "presentation",
    h1: "Convert PDF to PowerPoint Online",
    seoTitle: "PDF to PPT Converter Online – Free PDF to PowerPoint | PDF Master",
    seoDescription:
      "Convert PDF to PowerPoint online. Turn each PDF page into a PPTX slide as a high-quality image or editable elements. Free, fast and no software needed.",
    intro:
      "Turn a PDF into a PowerPoint presentation with two conversion modes. Image mode puts each page on a slide with the exact original look. Editable mode extracts text and images into elements you can edit in PowerPoint.",
    outputLabel: "PowerPoint presentation (PPTX)",
    fields: [
      {
        key: "mode",
        label: "Conversion mode",
        type: "select",
        defaultValue: "image",
        options: [
          { value: "image", label: "Image-based – exact visual appearance" },
          { value: "editable", label: "Editable – extract text and images" },
        ],
        help: "Image mode is best for presentations that must look identical. Editable mode is best when you need to change the content.",
      },
      {
        key: "slide_size",
        label: "Slide size",
        type: "select",
        defaultValue: "auto",
        options: [
          { value: "auto", label: "Match the PDF page" },
          { value: "16:9", label: "Widescreen (16:9)" },
          { value: "4:3", label: "Standard (4:3)" },
          { value: "a4", label: "A4 landscape" },
        ],
      },
      {
        key: "pages",
        label: "Pages (optional)",
        type: "text",
        placeholder: "All pages, e.g. 1-3,5",
      },
      {
        key: "dpi",
        label: "Image quality",
        type: "select",
        defaultValue: "150",
        showIf: (values) => values.mode !== "editable",
        options: [
          { value: "150", label: "150 DPI – balanced" },
          { value: "200", label: "200 DPI – sharp" },
          { value: "300", label: "300 DPI – maximum" },
        ],
      },
    ],
    steps: [
      { title: "Upload the PDF", text: "Add the document you want to present." },
      { title: "Pick a mode and slide size", text: "Choose image-based for fidelity or editable for changes." },
      { title: "Download the PPTX", text: "Open the presentation in PowerPoint, Keynote or Google Slides." },
    ],
    sections: [
      {
        heading: "Image-based vs editable conversion",
        paragraphs: [
          "Image-based conversion renders each PDF page at high resolution and places it on a separate slide. The result looks exactly like the original PDF, but the text on the slides is not editable.",
          "Editable conversion extracts text blocks and images and positions them as native PowerPoint shapes. You can change wording, colours and fonts afterwards, although complex layouts, charts and vector graphics are approximated.",
        ],
        bullets: [
          "Image mode: perfect visual fidelity, not editable",
          "Editable mode: real text boxes and images, approximate layout",
          "Both modes support page ranges and custom slide sizes",
        ],
      },
      {
        heading: "How PDF pages become slides",
        paragraphs: [
          "Each selected PDF page becomes one slide, in the same order. If you choose a fixed slide size, the page is scaled and centred so that nothing is cropped. With the automatic option the slide dimensions match the page exactly.",
          "The generated PPTX can be downloaded immediately after processing and opened in Microsoft PowerPoint, Apple Keynote, LibreOffice Impress or Google Slides.",
        ],
      },
    ],
    faqs: [
      {
        question: "Can I edit the slides after converting?",
        answer:
          "Use editable mode to get text boxes and images you can modify. Image-based slides are pictures of the page and cannot be edited without replacing them.",
      },
      {
        question: "Does each PDF page become a separate slide?",
        answer:
          "Yes. Every page in your selected range becomes its own slide, in the original order.",
      },
      {
        question: "Which slide sizes are supported?",
        answer:
          "You can match the PDF page exactly, or use widescreen 16:9, standard 4:3 or A4 landscape.",
      },
      {
        question: "Is there a page limit?",
        answer:
          "PDFs up to 500 pages are accepted by default. Very large documents may take longer to render.",
      },
      {
        question: "Can I convert only some pages?",
        answer:
          "Yes, enter a range such as 1-3,5 in the Pages field to include only those pages.",
      },
    ],
    related: ["pdf-to-word", "powerpoint-to-pdf", "pdf-to-jpg", "merge-pdf"],
    blogSlugs: ["how-to-convert-pdf-to-powerpoint"],
  },
  {
    slug: "word-to-pdf",
    name: "Word to PDF",
    shortName: "Word to PDF",
    cardDescription: "Convert DOCX files into clean, shareable PDF documents.",
    endpoint: "/convert/word-to-pdf",
    accept: ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    acceptLabel: "DOCX",
    multiple: false,
    minFiles: 1,
    icon: "file-text",
    h1: "Convert Word Documents to PDF Online",
    seoTitle: "Word to PDF Converter Online – Free DOCX to PDF | PDF Master",
    seoDescription:
      "Convert Word to PDF online for free. Upload a DOCX file and download a PDF that keeps your text, tables and images. No installation, no registration required.",
    intro:
      "Convert Microsoft Word documents to PDF for sharing, printing or archiving. PDF Master uses LibreOffice for high-fidelity conversion when available, with a built-in renderer as a fallback, so your document is always processed.",
    outputLabel: "PDF document",
    fields: [],
    steps: [
      { title: "Upload your DOCX", text: "Select a .docx file from your computer or drag it in." },
      { title: "Start the conversion", text: "PDF Master renders the document on the server." },
      { title: "Download the PDF", text: "Save the finished PDF and share it anywhere." },
    ],
    sections: [
      {
        heading: "How to convert Word to PDF",
        paragraphs: [
          "Upload a .docx document and press Convert. The server renders the document and returns a PDF with the same page size and content. Fonts, headings, tables and images are preserved as far as the rendering engine allows.",
          "LibreOffice produces the highest fidelity and is used automatically in production deployments. If it is not installed, PDF Master falls back to its built-in renderer, which preserves text and tables but may simplify advanced layouts.",
        ],
      },
      {
        heading: "Why convert Word to PDF?",
        bullets: [
          "PDF keeps the layout consistent on every device and operating system",
          "Recipients do not need Microsoft Word to open the document",
          "PDF files are harder to edit accidentally, which is ideal for contracts and reports",
          "PDF is the standard format for printing, archiving and official submissions",
        ],
        paragraphs: [
          "Legacy .doc files are not accepted because they are a different binary format. Open the file in Word and save it as .docx before uploading.",
        ],
      },
    ],
    faqs: [
      {
        question: "Is Word to PDF free?",
        answer: "Yes. Basic conversions are free with a 25 MB file limit and 20 conversions per day.",
      },
      {
        question: "Are .doc files supported?",
        answer: "Only modern .docx files are accepted. Save older .doc files as .docx in Word first.",
      },
      {
        question: "Will my formatting be preserved?",
        answer:
          "LibreOffice provides high-fidelity rendering. The built-in fallback keeps text and tables but may simplify complex layouts.",
      },
      {
        question: "Can I convert password-protected Word files?",
        answer: "No. Remove the password in Word before uploading the document.",
      },
      {
        question: "How long are files kept?",
        answer:
          "Converted files are deleted automatically after the retention period, 60 minutes by default.",
      },
    ],
    related: ["pdf-to-word", "powerpoint-to-pdf", "merge-pdf", "protect-pdf"],
    blogSlugs: ["how-to-convert-word-to-pdf"],
  },
  {
    slug: "powerpoint-to-pdf",
    name: "PowerPoint to PDF",
    shortName: "PPT to PDF",
    cardDescription: "Convert PPTX presentations into PDF files that open anywhere.",
    endpoint: "/convert/powerpoint-to-pdf",
    accept: ".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation",
    acceptLabel: "PPTX",
    multiple: false,
    minFiles: 1,
    icon: "file-input",
    h1: "Convert PowerPoint to PDF Online",
    seoTitle: "PowerPoint to PDF Converter Online – Free PPTX to PDF | PDF Master",
    seoDescription:
      "Convert PowerPoint to PDF online for free. Upload a PPTX file and download a PDF with your slides preserved. Works on any device, no software required.",
    intro:
      "Convert PowerPoint presentations into PDF files for easy sharing and printing. Slide dimensions and content are preserved, so your deck looks the same on any device without needing PowerPoint.",
    outputLabel: "PDF document",
    fields: [],
    steps: [
      { title: "Upload your PPTX", text: "Choose a modern PowerPoint file from your device." },
      { title: "Convert the presentation", text: "Slides are rendered to PDF pages on the server." },
      { title: "Download the PDF", text: "Share the deck with anyone, even without PowerPoint." },
    ],
    sections: [
      {
        heading: "How to convert PowerPoint to PDF",
        paragraphs: [
          "Upload a .pptx presentation and start the conversion. Each slide becomes a page in the resulting PDF, keeping the original slide size and aspect ratio. Text, images and basic shapes are preserved.",
          "The conversion is performed with LibreOffice when it is available. If not, PDF Master uses a built-in renderer that keeps slide text and pictures while simplifying advanced animations and effects.",
        ],
      },
      {
        heading: "When should you share a PDF instead of a PPTX?",
        bullets: [
          "The audience does not have PowerPoint installed",
          "You need a fixed layout that cannot be accidentally changed",
          "The deck will be printed or attached to an email",
          "You want a smaller, universally readable file for archiving",
        ],
      },
    ],
    faqs: [
      {
        question: "Are animations preserved?",
        answer:
          "PDF does not support PowerPoint animations. The visual content of each slide is preserved as a static page.",
      },
      {
        question: "Are .ppt files supported?",
        answer: "Only modern .pptx files are accepted. Save legacy .ppt files as .pptx first.",
      },
      {
        question: "Will the slide size be preserved?",
        answer: "Yes. The PDF page dimensions follow the original slide dimensions.",
      },
      {
        question: "Is there a slide limit?",
        answer:
          "Presentations are processed within the general 500-page limit. Extremely large decks may take longer.",
      },
      {
        question: "Does it cost anything?",
        answer: "No. Basic PowerPoint to PDF conversion is free without registration.",
      },
    ],
    related: ["pdf-to-powerpoint", "word-to-pdf", "merge-pdf", "compress-pdf"],
    blogSlugs: ["how-to-convert-pdf-to-powerpoint"],
  },
  {
    slug: "pdf-to-jpg",
    name: "PDF to JPG",
    shortName: "PDF to JPG",
    cardDescription: "Export every PDF page as a high-quality JPG image or ZIP archive.",
    endpoint: "/convert/pdf-to-jpg",
    accept: ".pdf,application/pdf",
    acceptLabel: "PDF",
    multiple: false,
    minFiles: 1,
    icon: "image",
    h1: "Convert PDF to JPG Online",
    seoTitle: "PDF to JPG Converter Online – Free PDF to Images | PDF Master",
    seoDescription:
      "Convert PDF pages to JPG images online. Choose the resolution and quality, download individual images or all pages as a ZIP. Free and easy to use.",
    intro:
      "Export PDF pages as JPG images for presentations, websites or social media. Choose the resolution and JPEG quality, then download individual pages or the complete set as a ZIP archive.",
    outputLabel: "JPG images and ZIP archive",
    fields: [
      {
        key: "pages",
        label: "Pages (optional)",
        type: "text",
        placeholder: "All pages, e.g. 1-3,5",
      },
      {
        key: "dpi",
        label: "Resolution",
        type: "select",
        defaultValue: "150",
        options: [
          { value: "72", label: "72 DPI – screen preview" },
          { value: "150", label: "150 DPI – recommended" },
          { value: "300", label: "300 DPI – print quality" },
        ],
      },
      {
        key: "quality",
        label: "JPEG quality",
        type: "select",
        defaultValue: "85",
        options: [
          { value: "60", label: "Smaller file" },
          { value: "75", label: "Balanced" },
          { value: "85", label: "High quality" },
          { value: "95", label: "Maximum quality" },
        ],
      },
    ],
    steps: [
      { title: "Upload a PDF", text: "Drag in the document you want as images." },
      { title: "Choose resolution", text: "Pick a DPI and quality level for your use case." },
      { title: "Download JPGs", text: "Get individual pages or a ZIP with every image." },
    ],
    sections: [
      {
        heading: "How to convert PDF to JPG",
        paragraphs: [
          "Upload your PDF, select the pages you need and choose the output resolution. Each page is rendered as a separate JPEG image. If the document has several pages, PDF Master also creates a ZIP archive so you can download everything at once.",
          "Higher DPI values produce sharper images and larger files. 150 DPI is a good default for screens, while 300 DPI is suitable for printing.",
        ],
      },
      {
        heading: "What affects image quality?",
        bullets: [
          "Resolution (DPI) controls the pixel dimensions of each image",
          "JPEG quality controls compression and visible artefacts",
          "The original page content is rendered directly, so text stays crisp",
        ],
        paragraphs: [
          "For transparent graphics or exact colour reproduction, a PNG export may be preferable. PDF Master's PDF to JPG tool focuses on fast, compact JPEG output for everyday use.",
        ],
      },
    ],
    faqs: [
      {
        question: "Can I download a single page?",
        answer:
          "Yes. After conversion, each page has its own download button, and the ZIP archive contains all selected pages.",
      },
      {
        question: "Which DPI should I choose?",
        answer:
          "Use 72 DPI for quick previews, 150 DPI for websites and 300 DPI for printing.",
      },
      {
        question: "Is the text still selectable?",
        answer:
          "No. JPG is an image format. Convert to Word or keep the PDF if you need selectable text.",
      },
      {
        question: "How many pages can I convert?",
        answer: "PDFs up to 500 pages are supported by default.",
      },
      {
        question: "Are my files deleted?",
        answer:
          "Yes, generated images and the uploaded PDF are removed automatically after the retention period.",
      },
    ],
    related: ["jpg-to-pdf", "pdf-to-word", "pdf-to-powerpoint", "compress-pdf"],
    blogSlugs: ["how-to-convert-pdf-to-jpg"],
  },
  {
    slug: "jpg-to-pdf",
    name: "JPG to PDF",
    shortName: "JPG to PDF",
    cardDescription: "Combine photos and scans into one neatly formatted PDF.",
    endpoint: "/convert/jpg-to-pdf",
    accept: ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp",
    acceptLabel: "JPG, PNG or WebP",
    multiple: true,
    minFiles: 1,
    icon: "images",
    h1: "Convert JPG to PDF Online",
    seoTitle: "JPG to PDF Converter Online – Free Images to PDF | PDF Master",
    seoDescription:
      "Convert JPG, PNG and WebP images to PDF online. Reorder images, choose page size and orientation, and download a single PDF. Free and no registration.",
    intro:
      "Combine one or more images into a single PDF document. Reorder your photos, choose A4 or Letter pages, set the orientation and margin, and download a clean PDF for sharing or printing.",
    outputLabel: "PDF document",
    fields: [
      {
        key: "page_size",
        label: "Page size",
        type: "select",
        defaultValue: "a4",
        options: [
          { value: "a4", label: "A4" },
          { value: "letter", label: "US Letter" },
          { value: "fit", label: "Fit page to image" },
        ],
      },
      {
        key: "orientation",
        label: "Orientation",
        type: "select",
        defaultValue: "auto",
        options: [
          { value: "auto", label: "Automatic" },
          { value: "portrait", label: "Portrait" },
          { value: "landscape", label: "Landscape" },
        ],
      },
      {
        key: "margin",
        label: "Margin (mm)",
        type: "text",
        defaultValue: "10",
        placeholder: "10",
        help: "0 to 50 mm. Ignored when the page fits the image exactly.",
      },
    ],
    steps: [
      { title: "Add your images", text: "Select one or many JPG, PNG or WebP files." },
      { title: "Arrange and configure", text: "Reorder images and choose page size and margins." },
      { title: "Download the PDF", text: "All images are combined into one PDF document." },
    ],
    sections: [
      {
        heading: "How to combine images into one PDF",
        paragraphs: [
          "Upload the images you want to include, use the arrow buttons to set the order, then choose your page format. PDF Master places each image on its own page, scales it to fit inside the margins and keeps the aspect ratio intact.",
          "With the fit option the page is sized exactly to the image, which is useful for screenshots and digital artwork. A4 and US Letter are better for printing photos and scans.",
        ],
      },
      {
        heading: "Tips for the best results",
        bullets: [
          "Use landscape orientation for wide photos and screenshots",
          "Keep a margin of at least 5 mm if you plan to print",
          "PNG images with transparency are placed on a white background",
          "Reorder images before converting to control page order",
        ],
      },
    ],
    faqs: [
      {
        question: "Can I add more than one image?",
        answer: "Yes. Upload up to 20 images and reorder them before converting.",
      },
      {
        question: "Which image formats are supported?",
        answer: "JPG, JPEG, PNG and WebP files are accepted.",
      },
      {
        question: "Is the image quality reduced?",
        answer:
          "Images are re-encoded at high quality when building the PDF. For maximum fidelity, keep the original files as well.",
      },
      {
        question: "Can I change the page order?",
        answer: "Yes, use the up and down arrows next to each uploaded image.",
      },
      {
        question: "Does this work on a phone?",
        answer:
          "Yes, the interface is responsive and works in modern mobile browsers.",
      },
    ],
    related: ["pdf-to-jpg", "merge-pdf", "compress-pdf", "pdf-to-word"],
    blogSlugs: ["how-to-convert-pdf-to-jpg"],
  },
  {
    slug: "merge-pdf",
    name: "Merge PDF",
    shortName: "Merge PDF",
    cardDescription: "Combine multiple PDF files into one document in your chosen order.",
    endpoint: "/tools/merge-pdf",
    accept: ".pdf,application/pdf",
    acceptLabel: "PDF",
    multiple: true,
    minFiles: 2,
    icon: "merge",
    h1: "Merge PDF Files Online for Free",
    seoTitle: "Merge PDF Online – Combine PDF Files Free | PDF Master",
    seoDescription:
      "Merge PDF files online for free. Upload multiple PDFs, reorder them and combine everything into one document. No watermark, no registration required.",
    intro:
      "Combine several PDF documents into a single file. Upload two or more PDFs, arrange them in the order you need, and download the merged document. The original pages are kept exactly as they are.",
    outputLabel: "Merged PDF",
    fields: [],
    steps: [
      { title: "Upload your PDFs", text: "Add two or more documents." },
      { title: "Set the order", text: "Use the arrows to arrange the files." },
      { title: "Download the merged PDF", text: "One document containing every page." },
    ],
    sections: [
      {
        heading: "How to merge PDF files",
        paragraphs: [
          "Upload the PDFs you want to combine, put them in the right order and click Merge. PDF Master copies every page into a new document without rasterising or altering the content, so text stays selectable and images keep their quality.",
          "There is no watermark and no forced registration. Encrypted PDFs must have their password removed before they can be merged.",
        ],
      },
      {
        heading: "Common uses for merging PDFs",
        bullets: [
          "Combining a contract, appendices and signatures into one file",
          "Joining scanned pages into a single archive",
          "Assembling reports from multiple departments",
          "Preparing application documents in the required order",
        ],
      },
    ],
    faqs: [
      {
        question: "How many PDFs can I merge?",
        answer: "Up to 20 files per request by default, subject to the total upload size limit.",
      },
      {
        question: "Can I reorder the files?",
        answer: "Yes, use the up and down arrows in the file list before starting the merge.",
      },
      {
        question: "Is the quality preserved?",
        answer:
          "Yes. Pages are copied into the new document rather than re-rendered, so quality is unchanged.",
      },
      {
        question: "Can I merge password-protected PDFs?",
        answer: "Remove the password first; encrypted files are rejected for security reasons.",
      },
      {
        question: "Is there a watermark?",
        answer: "No. The merged PDF is clean and ready to share.",
      },
    ],
    related: ["split-pdf", "compress-pdf", "extract-pdf-pages", "pdf-to-word"],
    blogSlugs: ["how-to-merge-pdf-files"],
  },
  {
    slug: "split-pdf",
    name: "Split PDF",
    shortName: "Split PDF",
    cardDescription: "Split a PDF into separate documents by page or custom ranges.",
    endpoint: "/tools/split-pdf",
    accept: ".pdf,application/pdf",
    acceptLabel: "PDF",
    multiple: false,
    minFiles: 1,
    icon: "split",
    h1: "Split PDF Files Online",
    seoTitle: "Split PDF Online – Separate PDF Pages Free | PDF Master",
    seoDescription:
      "Split PDF files online. Extract each page into its own PDF or create custom page ranges. Download individual files or a ZIP archive. Free and secure.",
    intro:
      "Separate a PDF into multiple documents. Split every page into its own file, or define custom ranges such as 1-3 and 4-8. Download the results individually or as a single ZIP archive.",
    outputLabel: "Split PDFs and ZIP archive",
    fields: [
      {
        key: "mode",
        label: "Split mode",
        type: "select",
        defaultValue: "ranges",
        options: [
          { value: "ranges", label: "Custom page ranges" },
          { value: "all", label: "One PDF per page" },
        ],
      },
      {
        key: "ranges",
        label: "Page ranges",
        type: "text",
        placeholder: "e.g. 1-3,4-8,9",
        showIf: (values) => values.mode === "ranges",
        help: "Each comma-separated range becomes a separate PDF.",
      },
    ],
    steps: [
      { title: "Upload the PDF", text: "Choose the document you want to split." },
      { title: "Define the ranges", text: "Split every page or enter custom ranges." },
      { title: "Download the files", text: "Get individual PDFs or a ZIP with all parts." },
    ],
    sections: [
      {
        heading: "How to split a PDF",
        paragraphs: [
          "Upload your document and choose a split mode. With custom ranges, every comma-separated group becomes a separate PDF: 1-3,4-8,9 produces three files. With one PDF per page, every page is exported individually.",
          "When more than one file is produced, PDF Master creates a ZIP archive for convenient downloading, and each individual PDF can also be downloaded separately.",
        ],
      },
      {
        heading: "When to split a PDF",
        bullets: [
          "Extract a single chapter from a large manual",
          "Separate invoices that were scanned in one batch",
          "Share only the relevant pages with a colleague",
          "Divide a combined report into department sections",
        ],
      },
    ],
    faqs: [
      {
        question: "Can I split specific ranges?",
        answer: "Yes, enter ranges such as 1-3,4-8,9 to create one PDF per range.",
      },
      {
        question: "Will the pages keep their quality?",
        answer: "Yes, pages are copied into new documents without re-rendering.",
      },
      {
        question: "How do I download the results?",
        answer: "Download the ZIP archive or pick individual PDFs from the results list.",
      },
      {
        question: "What happens if a range is invalid?",
        answer:
          "The conversion fails with a clear message explaining which page range is outside the document.",
      },
      {
        question: "Is splitting free?",
        answer: "Yes, basic splitting is free without an account.",
      },
    ],
    related: ["merge-pdf", "extract-pdf-pages", "compress-pdf", "rotate-pdf"],
    blogSlugs: ["how-to-extract-pages-from-pdf"],
  },
  {
    slug: "compress-pdf",
    name: "Compress PDF",
    shortName: "Compress PDF",
    cardDescription: "Reduce PDF file size with real compression and honest size reporting.",
    endpoint: "/tools/compress-pdf",
    accept: ".pdf,application/pdf",
    acceptLabel: "PDF",
    multiple: false,
    minFiles: 1,
    icon: "compress",
    h1: "Compress PDF Files Online",
    seoTitle: "Compress PDF Online – Reduce PDF File Size Free | PDF Master",
    seoDescription:
      "Compress PDF files online. Optimise images and PDF structure to reduce file size, with real before-and-after sizes. Free, secure and no registration.",
    intro:
      "Reduce the size of PDF files for email, upload forms or faster sharing. PDF Master recompresses images and optimises the document structure, then reports the real before-and-after size — never a simulated result.",
    outputLabel: "Compressed PDF",
    fields: [
      {
        key: "level",
        label: "Compression level",
        type: "select",
        defaultValue: "medium",
        options: [
          { value: "low", label: "Low – best quality" },
          { value: "medium", label: "Medium – recommended" },
          { value: "high", label: "High – smallest file" },
        ],
        help: "Higher compression reduces image resolution and quality further.",
      },
    ],
    steps: [
      { title: "Upload the PDF", text: "Choose the file you want to make smaller." },
      { title: "Choose a level", text: "Balance quality against file size." },
      { title: "Download the result", text: "See the actual size reduction before downloading." },
    ],
    sections: [
      {
        heading: "How PDF compression works",
        paragraphs: [
          "PDF Master reduces file size by re-encoding embedded images at a lower resolution and JPEG quality, and by cleaning up redundant document objects. Text remains vector-based and selectable.",
          "If the optimised file would not be smaller than the original, the original is returned unchanged and the result explicitly says that no reduction was possible. The compression percentage you see is measured from the real files.",
        ],
      },
      {
        heading: "Which compression level should I use?",
        bullets: [
          "Low: images up to 2200 px, quality 85 — good for documents with photos",
          "Medium: images up to 1600 px, quality 75 — a good everyday choice",
          "High: images up to 1100 px, quality 60 — smallest files, visible quality loss",
        ],
        paragraphs: [
          "PDFs that already contain only text or compressed images may not shrink. Scanned documents and image-heavy brochures benefit the most.",
        ],
      },
    ],
    faqs: [
      {
        question: "How much smaller will my PDF be?",
        answer:
          "It depends on the content. Image-heavy and scanned PDFs often shrink substantially; text-only files may already be optimised.",
      },
      {
        question: "Is the quality reduced?",
        answer:
          "Images are downsampled and recompressed. Text remains sharp and selectable.",
      },
      {
        question: "What if the file cannot be compressed?",
        answer:
          "PDF Master returns the original unchanged and tells you honestly instead of claiming a fake reduction.",
      },
      {
        question: "Does compression remove pages?",
        answer: "No. Every page and all text content are preserved.",
      },
      {
        question: "Is it free?",
        answer: "Yes, with the standard free plan limits.",
      },
    ],
    related: ["merge-pdf", "split-pdf", "pdf-to-jpg", "rotate-pdf"],
    blogSlugs: ["how-to-reduce-pdf-file-size"],
  },
  {
    slug: "rotate-pdf",
    name: "Rotate PDF",
    shortName: "Rotate PDF",
    cardDescription: "Fix sideways or upside-down pages and save the corrected PDF.",
    endpoint: "/tools/rotate-pdf",
    accept: ".pdf,application/pdf",
    acceptLabel: "PDF",
    multiple: false,
    minFiles: 1,
    icon: "rotate",
    h1: "Rotate PDF Pages Online",
    seoTitle: "Rotate PDF Online – Fix PDF Page Orientation Free | PDF Master",
    seoDescription:
      "Rotate PDF pages online. Turn all pages or selected pages by 90, 180 or 270 degrees and download the corrected document. Free and easy.",
    intro:
      "Fix scanned pages that appear sideways or upside down. Rotate every page or only selected pages by 90, 180 or 270 degrees and download the corrected PDF immediately.",
    outputLabel: "Rotated PDF",
    fields: [
      {
        key: "angle",
        label: "Rotation",
        type: "select",
        defaultValue: "90",
        options: [
          { value: "90", label: "90° clockwise" },
          { value: "180", label: "180°" },
          { value: "270", label: "90° counter-clockwise" },
        ],
      },
      {
        key: "pages",
        label: "Pages (optional)",
        type: "text",
        placeholder: "All pages, e.g. 1,3-5",
        help: "Only these pages will be rotated.",
      },
    ],
    steps: [
      { title: "Upload the PDF", text: "Choose the document with the wrong orientation." },
      { title: "Choose rotation", text: "Select the angle and, if needed, specific pages." },
      { title: "Download the PDF", text: "Save the corrected document." },
    ],
    sections: [
      {
        heading: "How to rotate PDF pages",
        paragraphs: [
          "Upload the PDF, select a rotation angle and optionally enter the pages that need fixing. The rotation is stored as a page property, so the content is not re-rendered and quality is untouched.",
          "All pages keep their original resolution and text remains selectable. The corrected file can be downloaded immediately.",
        ],
      },
      {
        heading: "Common rotation problems",
        bullets: [
          "Scanned pages saved in landscape but displayed in portrait",
          "Photos of documents imported upside down",
          "Mixed orientations after merging files from different sources",
          "Pages rotated incorrectly by a previous tool",
        ],
      },
    ],
    faqs: [
      {
        question: "Can I rotate only one page?",
        answer: "Yes, enter the page number in the Pages field, for example 3 or 1,3-5.",
      },
      {
        question: "Does rotation reduce quality?",
        answer: "No, the page content is not re-rendered; only its orientation is changed.",
      },
      {
        question: "Can I rotate by 45 degrees?",
        answer: "No, PDF page rotation supports 90, 180 and 270 degrees.",
      },
      {
        question: "Can I undo the rotation?",
        answer:
          "Yes, upload the result again and rotate it back, or keep a copy of the original file.",
      },
      {
        question: "Is this free?",
        answer: "Yes, rotating PDF pages is free with the standard limits.",
      },
    ],
    related: ["extract-pdf-pages", "split-pdf", "merge-pdf", "compress-pdf"],
    blogSlugs: ["how-to-extract-pages-from-pdf"],
  },
  {
    slug: "protect-pdf",
    name: "Protect PDF",
    shortName: "Protect PDF",
    cardDescription: "Add AES-256 password protection to confidential PDF documents.",
    endpoint: "/tools/protect-pdf",
    accept: ".pdf,application/pdf",
    acceptLabel: "PDF",
    multiple: false,
    minFiles: 1,
    icon: "lock",
    h1: "Protect PDF with a Password",
    seoTitle: "Protect PDF Online – Add Password Encryption Free | PDF Master",
    seoDescription:
      "Password-protect PDF files online with AES-256 encryption. Add a password to confidential documents and download the encrypted PDF securely.",
    intro:
      "Add a password to confidential PDF documents with strong encryption. PDF Master encrypts the file with AES-256 so it can only be opened by someone who knows the password. Passwords are never stored or logged.",
    outputLabel: "Protected PDF",
    fields: [
      {
        key: "password",
        label: "Password",
        type: "password",
        required: true,
        placeholder: "At least 6 characters",
        help: "Choose a strong password. It cannot be recovered if lost.",
      },
    ],
    confirmPassword: true,
    steps: [
      { title: "Upload the PDF", text: "Choose the document you want to protect." },
      { title: "Set a password", text: "Enter and confirm a strong password." },
      { title: "Download the encrypted PDF", text: "Share the file and password separately." },
    ],
    sections: [
      {
        heading: "How PDF password protection works",
        paragraphs: [
          "PDF Master encrypts the document with AES-256, the strongest standard supported by modern PDF readers. The password is used only to encrypt the file during processing and is never written to the database or logs.",
          "When the conversion finishes, download the protected PDF and share the password through a separate channel, such as a phone call or password manager.",
        ],
      },
      {
        heading: "Password safety advice",
        bullets: [
          "Use at least 12 characters with a mix of words, numbers and symbols",
          "Never send the password in the same email as the PDF",
          "Store passwords in a reputable password manager",
          "Keep an unencrypted backup if you cannot risk losing access",
        ],
        paragraphs: [
          "PDF Master cannot recover a lost password. If you forget it, the encrypted file cannot be opened.",
        ],
      },
    ],
    faqs: [
      {
        question: "Which encryption is used?",
        answer:
          "AES-256 when the server supports it, with RC4-128 as a clearly reported fallback. Modern PDF readers support both.",
      },
      {
        question: "Do you store my password?",
        answer:
          "No. The password is used only to encrypt the document during processing and is never stored or logged.",
      },
      {
        question: "Can I remove the password later?",
        answer:
          "Yes, open the PDF in a reader that supports decryption and save an unprotected copy, or use the password when the document is opened.",
      },
      {
        question: "What if I forget the password?",
        answer: "It cannot be recovered. Always keep a secure backup of the password.",
      },
      {
        question: "Is encryption free?",
        answer: "Yes, PDF protection is available on the free plan.",
      },
    ],
    related: ["compress-pdf", "merge-pdf", "split-pdf", "word-to-pdf"],
    blogSlugs: ["how-to-protect-a-pdf"],
  },
  {
    slug: "extract-pdf-pages",
    name: "Extract PDF Pages",
    shortName: "Extract Pages",
    cardDescription: "Pull selected pages out of a PDF into a new document.",
    endpoint: "/tools/extract-pages",
    accept: ".pdf,application/pdf",
    acceptLabel: "PDF",
    multiple: false,
    minFiles: 1,
    icon: "scissors",
    h1: "Extract Pages from a PDF Online",
    seoTitle: "Extract PDF Pages Online – Save Selected Pages Free | PDF Master",
    seoDescription:
      "Extract pages from a PDF online for free. Select individual pages or ranges and download a new PDF containing only those pages. Fast and secure.",
    intro:
      "Create a new PDF from selected pages of an existing document. Enter individual pages or ranges such as 2,5-7 and download a clean PDF with exactly the pages you need.",
    outputLabel: "Extracted pages PDF",
    fields: [
      {
        key: "pages",
        label: "Pages to extract",
        type: "text",
        required: true,
        placeholder: "e.g. 1-3,5",
        help: "Use commas for multiple selections. Pages are kept in the order you enter them.",
      },
    ],
    steps: [
      { title: "Upload the PDF", text: "Choose the source document." },
      { title: "Select pages", text: "Enter the pages or ranges you want to keep." },
      { title: "Download the new PDF", text: "Only the selected pages are included." },
    ],
    sections: [
      {
        heading: "How to extract pages from a PDF",
        paragraphs: [
          "Upload your document and enter the pages you want to keep, for example 1-3,5. PDF Master creates a new PDF containing exactly those pages, in the order you specified, without re-rendering the content.",
          "Text remains selectable, links and images are preserved, and the original document is not modified.",
        ],
      },
      {
        heading: "Extract vs split: which one do I need?",
        paragraphs: [
          "Extraction produces a single new PDF containing the pages you selected. Splitting produces multiple separate documents, one per page or per range.",
          "If you need one file with a few pages, use Extract Pages. If you need several independent files, use Split PDF.",
        ],
      },
    ],
    faqs: [
      {
        question: "Can I extract non-consecutive pages?",
        answer: "Yes, enter selections such as 1,4,7-9 to include exactly those pages.",
      },
      {
        question: "Does the page order change?",
        answer: "Pages are included in the order you enter them.",
      },
      {
        question: "Is the original file modified?",
        answer: "No. A new document is created and your upload is deleted afterwards.",
      },
      {
        question: "Can I extract pages from a protected PDF?",
        answer: "Remove the password first, then upload the unlocked file.",
      },
      {
        question: "Is there a page limit?",
        answer: "PDFs up to 500 pages are supported by default.",
      },
    ],
    related: ["split-pdf", "merge-pdf", "rotate-pdf", "compress-pdf"],
    blogSlugs: ["how-to-extract-pages-from-pdf"],
  },
];

export const TOOL_BY_SLUG: Record<string, ToolConfig> = Object.fromEntries(
  TOOLS.map((tool) => [tool.slug, tool]),
);

export const CONVERT_TOOLS = TOOLS.filter((tool) => tool.endpoint.startsWith("/convert"));
export const PDF_TOOLS = TOOLS.filter((tool) => tool.endpoint.startsWith("/tools"));
