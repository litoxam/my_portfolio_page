const myImage = document.querySelector(".about_photo");

myImage.addEventListener("click", () => {
    myImage.style.opacity = "0";

    setTimeout(() => {
        if (myImage.src.includes("about_photo")) {
            myImage.src = "./assets/lito-bnw.png";
        } else {
            myImage.src = "./assets/about_photo.png";
        }

        myImage.style.opacity = "1";
    }, 500);
});