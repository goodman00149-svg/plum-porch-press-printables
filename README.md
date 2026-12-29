# Plum Porch Press Free Printables

Static download page for the Plum Porch Press free printable activity pages.
Hosted on GitHub Pages. Structure:

- index.html: the page. One card per printable, anchor id = file base name.
- files/: printable PDFs (and *_answer.pdf answer keys where they exist).
- thumbs/: card pictures, 500 x 647. The first card of some sections is large
  and uses NAME_large.jpg, about 1003 x 1298.
- assets/: top picture, book covers, share picture, icon and fonts
  (Chelsea Market and Nunito, both under the SIL Open Font License).

Rules: no prices on the page, no sign-up form, no em dash characters in any
text. Book 3 (Two Pencils, One Road, B0HY5JYD8T) is on the page by owner
decision; when Amazon shows a buy button, remove the sentence "Brand new: the
buy button may take a few days to appear." New pages are added 2 to 3 per week, each with
its own permanent anchor link. Never change a card id: live pins link to it.

## Adding a page

1. Put the PDF in files/ and a 500 x 647 picture in thumbs/, same base name.
2. In index.html copy a card without the class "big" in the right section and
   change the base name (4 places), the title and the alt text.
3. If there is an answer key, add this right after the Download link:
   `<a class="ans" href="files/NAME_answer.pdf">Answers</a>`

The number of pages at the top counts the cards by itself.
