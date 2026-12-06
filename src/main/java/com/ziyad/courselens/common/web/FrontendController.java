package com.ziyad.courselens.common.web;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

// The frontend has one real page (index.html). When the user refreshes (F5) on a page
// like /courses/5, Spring has no file with that name, so we send index.html instead
// and the frontend shows the right screen by itself.
@Controller // not @RestController: we return a page, not JSON
public class FrontendController {

    @GetMapping({"/signup", "/login", "/focus-levels", "/courses/**", "/professor"})
    public String index() {
        return "forward:/index.html";
    }
}
