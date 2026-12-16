package com.ziyad.courselens.user.controller;

import com.ziyad.courselens.user.dto.UpdateProgramRequest;
import com.ziyad.courselens.user.dto.UpdateTrackRequest;
import com.ziyad.courselens.user.dto.UserProfileResponse;
import com.ziyad.courselens.user.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @PatchMapping("/me/track")
    @PreAuthorize("hasRole('STUDENT')")
    public UserProfileResponse updateUserTrack(@RequestBody @Valid UpdateTrackRequest request){
        return userService.updateTrack(request);
    }

    @PatchMapping("/me/program")
    @PreAuthorize("hasRole('STUDENT')")
    public UserProfileResponse updateUserProgram(@RequestBody @Valid UpdateProgramRequest request){
        return userService.updateProgram(request);
    }
}
